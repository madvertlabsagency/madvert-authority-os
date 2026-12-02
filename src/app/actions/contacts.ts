"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requirePermission } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { activity, audit } from "@/lib/server/log";

type R = { ok?: boolean; error?: string };
const err = (e: unknown): R => ({ error: e instanceof Error ? e.message : "Something went wrong." });

async function own(contactId: string) {
  const ctx = await requirePermission("records.write");
  const c = await db.contact.findFirst({ where: { id: contactId, workspaceId: ctx.workspace.id } });
  if (!c) throw new Error("Contact not found.");
  return { ctx, c };
}

export async function addNote(contactId: string, body: string): Promise<R> {
  try {
    const { ctx } = await own(contactId);
    await db.contactNote.create({ data: { contactId, body: z.string().trim().min(1).max(5000).parse(body), author: ctx.user.name } });
    revalidatePath(`/contacts/${contactId}`);
    return { ok: true };
  } catch (e) {
    return err(e);
  }
}

export async function setConsent(contactId: string, channel: "whatsapp" | "email" | "sms", granted: boolean): Promise<R> {
  try {
    const { ctx } = await own(contactId);
    await db.communicationConsent.create({ data: { contactId, channel, granted, source: "manual", note: `Set by ${ctx.user.name}` } });
    await audit(ctx.workspace.id, ctx.user.id, "consent_changed", contactId, { channel, granted });
    revalidatePath(`/contacts/${contactId}`);
    return { ok: true };
  } catch (e) {
    return err(e);
  }
}

export async function setOptOut(contactId: string, optedOut: boolean): Promise<R> {
  try {
    const { ctx, c } = await own(contactId);
    await db.contact.update({ where: { id: contactId }, data: { optedOut, optedOutAt: optedOut ? new Date() : null, reviewStatus: optedOut ? "opted_out" : c.reviewStatus === "opted_out" ? "eligible" : c.reviewStatus } });
    if (optedOut) await db.reviewRequest.updateMany({ where: { contactId, workspaceId: ctx.workspace.id }, data: { stage: "opted_out", nextFollowUpAt: null } });
    await activity(ctx.workspace.id, ctx.user.name, optedOut ? "opted_out" : "opted_in", "contact", contactId, `${c.firstName} ${optedOut ? "opted out" : "opted back in"}`);
    revalidatePath(`/contacts/${contactId}`);
    return { ok: true };
  } catch (e) {
    return err(e);
  }
}

export async function scheduleFollowUp(contactId: string, date: string | null): Promise<R> {
  try {
    await own(contactId);
    await db.contact.update({ where: { id: contactId }, data: { nextFollowUpAt: date ? new Date(`${date}T09:00:00Z`) : null } });
    revalidatePath(`/contacts/${contactId}`);
    revalidatePath("/follow-ups");
    return { ok: true };
  } catch (e) {
    return err(e);
  }
}

/** Right to be forgotten: removes the contact and their personal data; keeps anonymised counts. */
export async function eraseContact(contactId: string): Promise<R> {
  try {
    const ctx = await requirePermission("workspace.manage");
    const c = await db.contact.findFirst({ where: { id: contactId, workspaceId: ctx.workspace.id } });
    if (!c) throw new Error("Contact not found.");
    await db.$transaction([
      db.message.updateMany({ where: { contactId }, data: { body: "[erased]", subject: null } }),
      db.customerFeedback.updateMany({ where: { contactId }, data: { body: "[erased]" } }),
      db.contact.delete({ where: { id: contactId } }),
    ]);
    await audit(ctx.workspace.id, ctx.user.id, "contact_erased", contactId);
    revalidatePath("/contacts");
    return { ok: true };
  } catch (e) {
    return err(e);
  }
}
