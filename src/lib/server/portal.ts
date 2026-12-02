import "server-only";
import { hashToken } from "./crypto";
import { db } from "./db";
import { forward } from "./requests";
import { fireTrigger } from "./automation";

/** Resolves a public review link. Returns only what the page needs: no email, phone or internal data. */
export async function resolveToken(token: string) {
  if (!/^[A-Za-z0-9_-]{20,64}$/.test(token)) return null;
  const req = await db.reviewRequest.findUnique({ where: { tokenHash: hashToken(token) }, include: { contact: true, page: { include: { platforms: { where: { enabled: true }, orderBy: { position: "asc" } } } } } });
  if (!req) return null;
  if (req.expiresAt && req.expiresAt < new Date()) return { expired: true as const };
  const page = req.page ?? (await db.reviewPage.findFirst({ where: { workspaceId: req.workspaceId, published: true }, include: { platforms: { where: { enabled: true }, orderBy: { position: "asc" } } } }));
  if (!page) return null;
  return { expired: false as const, req, page, firstName: req.contact.firstName, service: req.serviceName ?? req.contact.services[0] ?? null, optedOut: req.contact.optedOut };
}

export async function recordEvent(workspaceId: string, requestId: string | null, type: string, data: Record<string, unknown> = {}) {
  await db.reviewEvent.create({ data: { workspaceId, requestId, type, data: data as object } });
  if (!requestId) return;
  const trig: Record<string, string> = { opened: "link_clicked", feedback: "feedback_submitted", testimonial: "testimonial_submitted" };
  if (trig[type]) {
    const rq = await db.reviewRequest.findUnique({ where: { id: requestId }, select: { contactId: true } });
    if (rq) await fireTrigger(workspaceId, trig[type], rq.contactId).catch(() => {});
  }
  const stageFor: Record<string, string> = { opened: "opened", portal_visit: "visited", feedback: "feedback", platform_click: "platform_opened", copy_review: "visited", testimonial: "testimonial" };
  const next = stageFor[type];
  if (!next) return;
  const r = await db.reviewRequest.findUnique({ where: { id: requestId } });
  if (!r) return;
  const stage = forward(r.stage, next);
  if (stage !== r.stage || (type === "opened" && !r.openedAt)) {
    await db.reviewRequest.update({ where: { id: requestId }, data: { stage, openedAt: r.openedAt ?? new Date() } });
    await db.contact.update({ where: { id: r.contactId }, data: { reviewStatus: stage } });
  }
}
