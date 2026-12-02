import "server-only";
import { db } from "./db";

export async function activity(workspaceId: string, actor: string, action: string, entityType: string, entityId: string | null, summary: string) {
  await db.activityLog.create({ data: { workspaceId, actor, action, entityType, entityId, summary } });
}

export async function audit(workspaceId: string | null, userId: string | null, action: string, target?: string, meta: Record<string, unknown> = {}) {
  await db.auditLog.create({ data: { workspaceId, userId, action, target, meta: meta as object } });
}

export async function notify(workspaceId: string, type: string, title: string, body?: string, href?: string) {
  await db.notification.create({ data: { workspaceId, type, title, body, href } });
}
