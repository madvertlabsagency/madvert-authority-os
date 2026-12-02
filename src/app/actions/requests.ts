"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { PIPELINE_STAGES } from "@/lib/defaults";
import { getCtx, requirePermission } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { activity } from "@/lib/server/log";
import { deliver } from "@/lib/server/messaging";
import { canRequest, createRequest, render, setStage, templateVars } from "@/lib/server/requests";

const err = (e: unknown) => ({ error: e instanceof Error ? e.message : "Something went wrong." });

/** Step 1: create or reuse the personal link and render the chosen template. Nothing is sent yet. */
export async function prepareRequest(input: { contactId: string; channel: "whatsapp" | "email" | "sms"; pageId?: string; templateId?: string }) {
  try {
    const ctx = await requirePermission("records.write");
    const check = await canRequest(ctx, input.contactId, input.channel);
    if (!check.ok) return { error: check.reason };
    const { request, link, reused } = await createRequest(ctx, { contactId: input.contactId, pageId: input.pageId, channel: input.channel });
    const tpl = input.templateId
      ? await db.communicationTemplate.findFirst({ where: { id: input.templateId, workspaceId: ctx.workspace.id } })
      : await db.communicationTemplate.findFirst({ where: { workspaceId: ctx.workspace.id, channel: input.channel, purpose: "request", isDemo: false }, orderBy: { createdAt: "asc" } });
    const { vars, contact } = await templateVars(ctx, input.contactId, link);
    revalidatePath("/requests");
    return {
      ok: true,
      requestId: request.id,
      link,
      reused,
      warning: check.warning,
      body: render(tpl?.body ?? "Hi {{first_name}}, would you share your experience? {{review_link}}", vars),
      subject: tpl?.subject ? render(tpl.subject, vars) : `${contact.firstName}, would you share your experience with ${ctx.workspace.name}?`,
      to: input.channel === "email" ? contact.email : contact.whatsapp || contact.phone,
      testMode: ctx.workspace.testMode,
    };
  } catch (e) {
    return err(e);
  }
}

/** Step 2: send (email/SMS) or log and open (WhatsApp click-to-chat). */
export async function sendPrepared(input: { requestId: string; channel: "whatsapp" | "email" | "sms"; body: string; subject?: string }) {
  try {
    const ctx = await requirePermission("records.write");
    const body = z.string().trim().min(5).max(4000).parse(input.body);
    const req = await db.reviewRequest.findFirst({ where: { id: input.requestId, workspaceId: ctx.workspace.id }, include: { campaign: true } });
    if (!req) return { error: "Request not found." };
    if (input.channel !== "whatsapp" && !ctx.workspace.testMode) await requirePermission("campaigns.approve");
    const res = await deliver(ctx, { contactId: req.contactId, channel: input.channel, body, subject: input.subject, requestId: req.id, campaignFollowUps: (req.campaign?.followUps as number[] | undefined) ?? undefined });
    revalidatePath("/requests");
    revalidatePath(`/contacts/${req.contactId}`);
    return res.ok ? { ok: true, status: res.status, waUrl: res.waUrl } : { error: res.error };
  } catch (e) {
    return err(e);
  }
}

export async function moveRequest(requestId: string, stage: string): Promise<{ ok?: boolean; error?: string }> {
  try {
    const ctx = await requirePermission("records.write");
    if (!PIPELINE_STAGES.some((s) => s.key === stage)) return { error: "Unknown stage." };
    const req = await db.reviewRequest.findFirst({ where: { id: requestId, workspaceId: ctx.workspace.id } });
    if (!req) return { error: "Request not found." };
    if (stage === "verified") {
      const hasReview = await db.review.findFirst({ where: { workspaceId: ctx.workspace.id, contactId: req.contactId, verification: { in: ["verified", "synced"] } } });
      if (!hasReview) return { error: "Add the customer's review and mark it verified first. Opening a review link is not proof a review was posted." };
    }
    await setStage(ctx.workspace.id, requestId, stage, ctx.user.name);
    await activity(ctx.workspace.id, ctx.user.name, "moved", "review_request", requestId, `Moved a review request to ${PIPELINE_STAGES.find((s) => s.key === stage)?.label}`);
    revalidatePath("/requests");
    return { ok: true };
  } catch (e) {
    return err(e);
  }
}

/** Adds eligible contacts to the pipeline without sending anything. */
export async function addToPipeline(contactIds: string[]): Promise<{ ok?: boolean; error?: string; added?: number }> {
  try {
    const ctx = await requirePermission("records.write");
    let added = 0;
    for (const id of contactIds.slice(0, 500)) {
      const c = await db.contact.findFirst({ where: { id, workspaceId: ctx.workspace.id, optedOut: false } });
      if (!c) continue;
      await createRequest(ctx, { contactId: id, channel: c.preferredChannel, stage: "eligible" });
      added++;
    }
    revalidatePath("/requests");
    return { ok: true, added };
  } catch (e) {
    return err(e);
  }
}

export async function listContactsForPicker(q: string) {
  const ctx = await getCtx();
  const ci = { contains: q, mode: "insensitive" as const };
  return db.contact.findMany({
    where: { workspaceId: ctx.workspace.id, deletedAt: null, ...ctx.demo, ...(q ? { OR: [{ firstName: ci }, { lastName: ci }, { email: ci }, { phone: ci }] } : {}) },
    select: { id: true, firstName: true, lastName: true, email: true, whatsapp: true, phone: true, preferredChannel: true, optedOut: true, reviewStatus: true, isDemo: true },
    take: 20,
    orderBy: { updatedAt: "desc" },
  });
}
