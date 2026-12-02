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

/** Generic "turn this into a task" used by Content Authority and the assistant's plan. */
export async function createTask(input: { title: string; description?: string; relatedType?: string; relatedId?: string; priority?: "high" | "normal" | "low" }): Promise<{ ok?: boolean; error?: string }> {
  try {
    const ctx = await requirePermission("records.write");
    const title = String(input.title ?? "").trim().slice(0, 200);
    if (title.length < 3) return { error: "Task title is too short." };
    const dup = await db.task.findFirst({ where: { workspaceId: ctx.workspace.id, title, status: { not: "done" } } });
    if (dup) return { error: "That task is already open." };
    await db.task.create({ data: { workspaceId: ctx.workspace.id, title, description: input.description?.slice(0, 2000) ?? null, relatedType: input.relatedType ?? null, relatedId: input.relatedId ?? null, priority: input.priority ?? "normal" } });
    revalidatePath("/tasks");
    return { ok: true };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Could not create the task." };
  }
}

export async function saveSegmentFilters(id: string, f: { status?: string; reviewStatus?: string; channel?: string; tags?: string[] }): Promise<{ ok?: boolean; error?: string }> {
  try {
    const ctx = await requirePermission("records.write");
    const s = await db.segment.findFirst({ where: { id, workspaceId: ctx.workspace.id } });
    if (!s) return { error: "Segment not found." };
    const clean = z.object({ status: z.string().max(40).optional(), reviewStatus: z.string().max(40).optional(), channel: z.string().max(20).optional(), tags: z.array(z.string().max(40)).max(20).optional() }).parse(f);
    await db.segment.update({ where: { id }, data: { filters: Object.fromEntries(Object.entries(clean).filter(([, v]) => (Array.isArray(v) ? v.length : v))) } });
    revalidatePath(`/segments/${id}`);
    return { ok: true };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Could not save." };
  }
}
