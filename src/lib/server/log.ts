import "server-only";
import { db } from "./db";

export async function activity(workspaceId: string, actor: string, action: string, entityType: string, entityId: string | null, summary: string) {
  await db.activityLog.create({ data: { workspaceId, actor, action, entityType, entityId, summary } });
}

export async function audit(workspaceId: string | null, userId: string | null, action: string, target?: string, meta: Record<string, unknown> = {}) {
  await db.auditLog.create({ data: { workspaceId, userId, action, target, meta: meta as object } });
}

const PREF: Record<string, string> = { feedback_negative: "negative_feedback", testimonial: "testimonial", campaign: "campaign", ai_measurement: "ai_measurement", review: "new_review", listing: "listing" };

/** In-app notification, respecting the workspace's notification preferences. */
export async function notify(workspaceId: string, type: string, title: string, body?: string, href?: string) {
  const pref = PREF[type];
  if (pref) {
    const s = await db.appSetting.findUnique({ where: { workspaceId_key: { workspaceId, key: "notification_prefs" } } });
    if ((s?.value as Record<string, boolean> | undefined)?.[pref] === false) return;
  }
  await db.notification.create({ data: { workspaceId, type, title, body, href } });
}
