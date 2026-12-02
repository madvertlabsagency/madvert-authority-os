"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { FINAL_STAGES } from "@/lib/defaults";
import { requirePermission } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { activity, notify } from "@/lib/server/log";
import { dispatchWebhook } from "@/lib/server/webhooks";
import { deliver } from "@/lib/server/messaging";
import { canRequest, createRequest, render, templateVars } from "@/lib/server/requests";

type R = { ok?: boolean; error?: string; id?: string; preview?: string; sent?: number; skipped?: { name: string; reason: string }[]; manual?: { name: string; waUrl: string }[] };
const err = (e: unknown): R => ({ error: e instanceof z.ZodError ? (e.issues[0]?.message ?? "Invalid") : e instanceof Error ? e.message : "Something went wrong." });

const schema = z.object({
  name: z.string().trim().min(2).max(120),
  objective: z.string().trim().max(400).default(""),
  channel: z.enum(["whatsapp", "email", "sms"]),
  pageId: z.string().min(1, "Choose a review page"),
  templateId: z.string().min(1, "Choose a message template"),
  destinations: z.array(z.string()).max(20),
  sendAt: z.string().default(""),
  followUps: z.array(z.number().int().min(1).max(60)).max(5),
  maxFollowUps: z.number().int().min(0).max(5),
  contactIds: z.array(z.string()).max(2000),
  segmentId: z.string().optional(),
});
export type CampaignInput = z.input<typeof schema>;

async function segmentContacts(workspaceId: string, segmentId: string) {
  const s = await db.segment.findFirst({ where: { id: segmentId, workspaceId } });
  if (!s) return [];
  const f = s.filters as { status?: string; reviewStatus?: string; tags?: string[]; channel?: string };
  const rows = await db.contact.findMany({ where: { workspaceId, deletedAt: null, optedOut: false, ...(f.status ? { status: f.status } : {}), ...(f.reviewStatus ? { reviewStatus: f.reviewStatus } : {}), ...(f.channel ? { preferredChannel: f.channel } : {}), ...(f.tags?.length ? { tags: { hasSome: f.tags } } : {}) }, select: { id: true } });
  return rows.map((r) => r.id);
}

export async function createCampaign(input: CampaignInput): Promise<R> {
  try {
    const ctx = await requirePermission("records.write");
    const d = schema.parse(input);
    const ids = new Set(d.contactIds);
    if (d.segmentId) (await segmentContacts(ctx.workspace.id, d.segmentId)).forEach((i) => ids.add(i));
    if (!ids.size) return { error: "Choose at least one customer or a segment." };
    const c = await db.reviewCampaign.create({
      data: {
        workspaceId: ctx.workspace.id,
        name: d.name,
        objective: d.objective || null,
        channel: d.channel,
        pageId: d.pageId,
        templateId: d.templateId,
        destinations: d.destinations,
        sendAt: d.sendAt ? new Date(d.sendAt) : null,
        followUps: d.followUps,
        maxFollowUps: d.maxFollowUps,
        status: "draft",
        members: { create: [...ids].map((contactId) => ({ contactId })) },
      },
    });
    await activity(ctx.workspace.id, ctx.user.name, "created", "campaign", c.id, `Created campaign ${d.name} with ${ids.size} customer(s)`);
    revalidatePath("/campaigns");
    return { ok: true, id: c.id };
  } catch (e) {
    return err(e);
  }
}

/**
 * Approve and launch. Email/SMS go out now (or at sendAt via cron); WhatsApp messages are
 * prepared as click-to-chat links for a team member to send one by one.
 */
export async function launchCampaign(id: string, opts: { testTo?: string } = {}): Promise<R> {
  try {
    const ctx = await requirePermission("campaigns.approve");
    const c = await db.reviewCampaign.findFirst({ where: { id, workspaceId: ctx.workspace.id }, include: { members: { include: { contact: true } } } });
    if (!c) return { error: "Campaign not found." };
    const tpl = c.templateId ? await db.communicationTemplate.findFirst({ where: { id: c.templateId, workspaceId: ctx.workspace.id } }) : null;
    if (!tpl) return { error: "The campaign's template no longer exists." };
    if (c.channel === "whatsapp" && tpl.approval !== "approved" && !ctx.workspace.testMode) {
      // Manual click-to-chat does not need Meta approval, but flag it for automated sends later.
    }
    if (opts.testTo) {
      const sample = c.members[0]?.contact;
      const vars = sample ? (await templateVars(ctx, sample.id, `${process.env.APP_URL ?? ""}/review/example-test-link`)).vars : {};
      return { ok: true, preview: render(tpl.body, vars) };
    }
    if (c.sendAt && c.sendAt > new Date()) {
      await db.reviewCampaign.update({ where: { id }, data: { status: "scheduled", approvedBy: ctx.user.name, approvedAt: new Date() } });
      revalidatePath(`/campaigns/${id}`);
      return { ok: true, sent: 0 };
    }
    await db.reviewCampaign.update({ where: { id }, data: { status: "active", approvedBy: ctx.user.name, approvedAt: new Date() } });
    const res = await runCampaignSend(id);
    revalidatePath(`/campaigns/${id}`);
    return res;
  } catch (e) {
    return err(e);
  }
}

export async function runCampaignSend(id: string): Promise<R> {
  const ctx = await requirePermission("campaigns.approve");
  const c = await db.reviewCampaign.findFirst({ where: { id, workspaceId: ctx.workspace.id }, include: { members: { include: { contact: true } } } });
  if (!c) return { error: "Campaign not found." };
  const tpl = await db.communicationTemplate.findFirst({ where: { id: c.templateId ?? "", workspaceId: ctx.workspace.id } });
  if (!tpl) return { error: "Template missing." };
  let sent = 0;
  const skipped: { name: string; reason: string }[] = [];
  const manual: { name: string; waUrl: string }[] = [];
  for (const m of c.members) {
    const name = `${m.contact.firstName} ${m.contact.lastName ?? ""}`.trim();
    if (m.status === "sent") continue;
    const check = await canRequest(ctx, m.contactId, c.channel);
    if (!check.ok) {
      skipped.push({ name, reason: check.reason ?? "Not allowed" });
      await db.campaignMember.update({ where: { id: m.id }, data: { status: "skipped" } });
      continue;
    }
    const { request, link } = await createRequest(ctx, { contactId: m.contactId, pageId: c.pageId, campaignId: c.id, channel: c.channel });
    const { vars } = await templateVars(ctx, m.contactId, link);
    const r = await deliver(ctx, { contactId: m.contactId, channel: c.channel as "email", body: render(tpl.body, vars), subject: tpl.subject ? render(tpl.subject, vars) : undefined, requestId: request.id, campaignFollowUps: c.followUps as number[] });
    if (r.ok) {
      sent++;
      await db.campaignMember.update({ where: { id: m.id }, data: { status: "sent" } });
      if (r.waUrl) manual.push({ name, waUrl: r.waUrl });
    } else skipped.push({ name, reason: r.error ?? "Failed" });
  }
  await activity(ctx.workspace.id, ctx.user.name, "launched", "campaign", id, `Campaign ${c.name}: ${sent} prepared or sent, ${skipped.length} skipped`);
  await notify(ctx.workspace.id, "campaign", `Campaign "${c.name}" launched`, `${sent} sent or prepared · ${skipped.length} skipped`, `/campaigns/${id}`);
  await dispatchWebhook(ctx.workspace.id, "campaign.launched", { campaignId: id, name: c.name, sent, skipped: skipped.length }).catch(() => undefined);
  revalidatePath(`/campaigns/${id}`);
  return { ok: true, sent, skipped, manual };
}

export async function setCampaignStatus(id: string, status: "active" | "paused" | "completed"): Promise<R> {
  try {
    const ctx = await requirePermission("campaigns.approve");
    const c = await db.reviewCampaign.findFirst({ where: { id, workspaceId: ctx.workspace.id } });
    if (!c) return { error: "Campaign not found." };
    await db.reviewCampaign.update({ where: { id }, data: { status } });
    if (status !== "active") await db.reviewRequest.updateMany({ where: { campaignId: id, workspaceId: ctx.workspace.id }, data: { nextFollowUpAt: null } });
    await activity(ctx.workspace.id, ctx.user.name, status, "campaign", id, `Campaign ${c.name} ${status}`);
    revalidatePath(`/campaigns/${id}`);
    return { ok: true };
  } catch (e) {
    return err(e);
  }
}

export async function duplicateCampaign(id: string): Promise<R> {
  try {
    const ctx = await requirePermission("records.write");
    const c = await db.reviewCampaign.findFirst({ where: { id, workspaceId: ctx.workspace.id }, include: { members: true } });
    if (!c) return { error: "Campaign not found." };
    const done = await db.contact.findMany({ where: { id: { in: c.members.map((m) => m.contactId) }, OR: [{ optedOut: true }, { reviewStatus: { in: FINAL_STAGES } }] }, select: { id: true } });
    const skip = new Set(done.map((x) => x.id));
    const n = await db.reviewCampaign.create({ data: { workspaceId: ctx.workspace.id, name: `${c.name} (copy)`, objective: c.objective, channel: c.channel, pageId: c.pageId, templateId: c.templateId, destinations: c.destinations, followUps: c.followUps ?? [3, 7], maxFollowUps: c.maxFollowUps, members: { create: c.members.filter((m) => !skip.has(m.contactId)).map((m) => ({ contactId: m.contactId })) } } });
    revalidatePath("/campaigns");
    return { ok: true, id: n.id };
  } catch (e) {
    return err(e);
  }
}
