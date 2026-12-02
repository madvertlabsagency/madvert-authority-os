"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requirePermission } from "@/lib/server/auth";
import { db } from "@/lib/server/db";

type R = { ok?: boolean; error?: string };

/** Logs a message that happened outside the system (e.g. the customer's WhatsApp reply). */
export async function logMessage(input: { contactId: string; channel: "whatsapp" | "email" | "sms"; body: string; direction: "inbound" | "outbound" }): Promise<R> {
  try {
    const ctx = await requirePermission("records.write");
    const d = z.object({ contactId: z.string(), channel: z.enum(["whatsapp", "email", "sms"]), body: z.string().trim().min(1).max(4000), direction: z.enum(["inbound", "outbound"]) }).parse(input);
    const c = await db.contact.findFirst({ where: { id: d.contactId, workspaceId: ctx.workspace.id } });
    if (!c) return { error: "Contact not found." };
    const conv = await db.conversation.upsert({ where: { workspaceId_contactId_channel: { workspaceId: ctx.workspace.id, contactId: c.id, channel: d.channel } }, create: { workspaceId: ctx.workspace.id, contactId: c.id, channel: d.channel }, update: { lastMessageAt: new Date() } });
    await db.message.create({ data: { workspaceId: ctx.workspace.id, conversationId: conv.id, contactId: c.id, channel: d.channel, direction: d.direction, body: d.body, status: d.direction === "inbound" ? "delivered" : "manual", provider: "manual_log", sentAt: new Date() } });
    revalidatePath("/conversations");
    return { ok: true };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Could not log message." };
  }
}

export async function markNotifications(ids: string[] | "all"): Promise<R> {
  const ctx = await requirePermission("records.read");
  await db.notification.updateMany({ where: { workspaceId: ctx.workspace.id, readAt: null, ...(ids === "all" ? {} : { id: { in: ids } }) }, data: { readAt: new Date() } });
  revalidatePath("/", "layout");
  return { ok: true };
}
