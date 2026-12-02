import "server-only";
import { FINAL_STAGES } from "@/lib/defaults";
import type { Ctx } from "./auth";
import { newToken, open, seal } from "./crypto";
import { db } from "./db";
import { activity } from "./log";
import { dispatchWebhook } from "./webhooks";

export const appUrl = () => (process.env.APP_URL || "http://localhost:3400").replace(/\/$/, "");
export const reviewLink = (token: string) => `${appUrl()}/r/${token}`;

/** Fills {{variables}} in a template. Unknown variables are left visible so they get noticed. */
export function render(body: string, vars: Record<string, string | null | undefined>) {
  return body.replace(/\{\{\s*(\w+)\s*\}\}/g, (m, k: string) => (vars[k] != null ? String(vars[k]) : k === "service_name" ? "" : m));
}

export async function templateVars(ctx: Ctx, contactId: string, link: string) {
  const c = await db.contact.findFirst({ where: { id: contactId, workspaceId: ctx.workspace.id }, include: { company: true } });
  if (!c) throw new Error("Contact not found.");
  return {
    contact: c,
    vars: {
      first_name: c.firstName,
      company_name: c.company?.name ?? "",
      service_name: c.services[0] ? ` on ${c.services[0]}` : "",
      review_link: link,
      account_manager: c.accountManager || ctx.user.name,
      brand_name: ctx.workspace.name,
    },
  };
}

/** Consent and frequency rules applied before any request or reminder. */
export async function canRequest(ctx: Ctx, contactId: string, channel: string) {
  const c = await db.contact.findFirst({ where: { id: contactId, workspaceId: ctx.workspace.id }, include: { consents: { where: { channel }, orderBy: { createdAt: "desc" }, take: 1 } } });
  if (!c) return { ok: false, reason: "Contact not found." };
  if (c.optedOut) return { ok: false, reason: `${c.firstName} has opted out of messages.` };
  if (FINAL_STAGES.includes(c.reviewStatus)) return { ok: false, reason: `${c.firstName} has already completed or declined the review request.` };
  if (c.consents[0] && !c.consents[0].granted) return { ok: false, reason: `${c.firstName} has not given consent for ${channel}.` };
  const freq = await db.appSetting.findUnique({ where: { workspaceId_key: { workspaceId: ctx.workspace.id, key: "frequency_days" } } });
  const days = Number(freq?.value ?? 30);
  const recent = await db.reviewRequest.findFirst({ where: { contactId, workspaceId: ctx.workspace.id, sentAt: { gte: new Date(Date.now() - days * 86400000) } } });
  if (recent) return { ok: true, warning: `A request was already sent in the last ${days} days. Reuse that link instead of starting a new request.`, existing: recent.id };
  return { ok: true };
}

/** Creates (or reuses) a personal review request with a secure token. */
export async function createRequest(ctx: Ctx, input: { contactId: string; pageId?: string | null; campaignId?: string | null; channel: string; stage?: string }) {
  const existing = await db.reviewRequest.findFirst({ where: { contactId: input.contactId, workspaceId: ctx.workspace.id, stage: { notIn: FINAL_STAGES }, tokenEnc: { not: null }, ...(input.campaignId ? { campaignId: input.campaignId } : {}) }, orderBy: { createdAt: "desc" } });
  if (existing?.tokenEnc) return { request: existing, link: reviewLink(open(existing.tokenEnc)), reused: true };
  const page = input.pageId ? await db.reviewPage.findFirst({ where: { id: input.pageId, workspaceId: ctx.workspace.id } }) : await db.reviewPage.findFirst({ where: { workspaceId: ctx.workspace.id, published: true }, orderBy: { createdAt: "asc" } });
  const tokenDays = await db.appSetting.findUnique({ where: { workspaceId_key: { workspaceId: ctx.workspace.id, key: "token_days" } } });
  const t = newToken();
  const request = await db.reviewRequest.create({
    data: {
      workspaceId: ctx.workspace.id,
      contactId: input.contactId,
      pageId: page?.id ?? null,
      campaignId: input.campaignId ?? null,
      tokenHash: t.hash,
      tokenHint: t.hint,
      tokenEnc: seal(t.token),
      channel: input.channel,
      stage: input.stage ?? "scheduled",
      expiresAt: new Date(Date.now() + Number(tokenDays?.value ?? 90) * 86400000),
    },
  });
  await db.contact.update({ where: { id: input.contactId }, data: { reviewStatus: input.stage ?? "scheduled" } });
  await activity(ctx.workspace.id, ctx.user.name, "created", "review_request", request.id, "Created a personal review link");
  return { request, link: reviewLink(t.token), reused: false };
}

export async function setStage(workspaceId: string, requestId: string, stage: string, actor: string) {
  const r = await db.reviewRequest.update({ where: { id: requestId }, data: { stage, ...(FINAL_STAGES.includes(stage) ? { completedAt: new Date(), nextFollowUpAt: null } : {}) } });
  await db.contact.update({ where: { id: r.contactId }, data: { reviewStatus: stage, ...(stage === "opted_out" ? { optedOut: true, optedOutAt: new Date() } : {}) } });
  await db.reviewEvent.create({ data: { workspaceId, requestId, type: "stage_change", data: { stage, actor } } });
  await dispatchWebhook(workspaceId, "request.stage_changed", { requestId, contactId: r.contactId, stage }).catch(() => undefined);
  return r;
}

/** Stage order, used so automatic events only ever move a request forward. */
export const STAGE_ORDER = ["eligible", "scheduled", "sent", "opened", "visited", "feedback", "platform_opened", "awaiting_verification", "testimonial", "verified", "completed"];
export function forward(current: string, next: string) {
  if (["opted_out", "completed", "verified"].includes(current)) return current;
  return STAGE_ORDER.indexOf(next) > STAGE_ORDER.indexOf(current) ? next : current;
}
