import "server-only";
import type { Ctx } from "./auth";
import { open } from "./crypto";
import { db } from "./db";
import { sendEmail } from "./email";
import { activity } from "./log";
import { forward } from "./requests";

export const waNumber = (n?: string | null) => (n ?? "").replace(/[^\d]/g, "").replace(/^0+(?=3\d{9}$)/, "92");
export const waLink = (phone: string | null | undefined, text: string) => {
  const n = waNumber(phone);
  return `https://wa.me/${n}?text=${encodeURIComponent(text)}`;
};

type SendInput = { contactId: string; channel: "whatsapp" | "email" | "sms"; body: string; subject?: string; requestId?: string | null; campaignFollowUps?: number[] };
export type SendResult = { ok: boolean; status: string; error?: string; waUrl?: string; messageId?: string };

async function twilio(workspaceId: string) {
  const cfg = await db.integrationConfig.findUnique({ where: { workspaceId_provider: { workspaceId, provider: "twilio" } } });
  if (cfg?.status !== "connected" || !cfg.secretEnc) return null;
  const s = JSON.parse(open(cfg.secretEnc)) as { auth_token: string };
  const c = cfg.config as { account_sid: string; from_number: string };
  return { sid: c.account_sid, from: c.from_number, token: s.auth_token };
}

/**
 * Records and (where configured and allowed) delivers one message.
 *  - WhatsApp: manual click-to-chat. The message is logged and a wa.me link is returned for the team member to send.
 *  - Email: sent through Resend unless the workspace is in Test Mode.
 *  - SMS: sent through Twilio unless the workspace is in Test Mode.
 */
export async function deliver(ctx: Ctx, m: SendInput): Promise<SendResult> {
  const contact = await db.contact.findFirst({ where: { id: m.contactId, workspaceId: ctx.workspace.id } });
  if (!contact) return { ok: false, status: "failed", error: "Contact not found." };
  if (contact.optedOut) return { ok: false, status: "failed", error: `${contact.firstName} has opted out.` };

  let status = "draft";
  let provider = "";
  let providerId: string | undefined;
  let error: string | undefined;
  let waUrl: string | undefined;

  if (m.channel === "whatsapp") {
    const phone = contact.whatsapp || contact.phone;
    if (!phone) return { ok: false, status: "failed", error: "This contact has no WhatsApp number." };
    waUrl = waLink(phone, m.body);
    status = "manual";
    provider = "manual_whatsapp";
  } else if (m.channel === "email") {
    if (!contact.email) return { ok: false, status: "failed", error: "This contact has no email address." };
    provider = "resend";
    if (ctx.workspace.testMode) status = "test";
    else {
      const r = await sendEmail({ to: [contact.email], subject: m.subject || `A note from ${ctx.workspace.name}`, text: m.body, replyTo: "team@madvertlabs.com" }, ctx.workspace.id);
      if (r.ok) {
        status = "sent";
        providerId = r.id;
      } else {
        status = "failed";
        error = r.error;
      }
    }
  } else {
    const phone = contact.phone || contact.whatsapp;
    if (!phone) return { ok: false, status: "failed", error: "This contact has no phone number." };
    provider = "twilio";
    if (ctx.workspace.testMode) status = "test";
    else {
      const t = await twilio(ctx.workspace.id);
      if (!t) {
        status = "failed";
        error = "SMS is not configured. Connect Twilio in Integrations.";
      } else {
        const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${t.sid}/Messages.json`, {
          method: "POST",
          headers: { Authorization: `Basic ${Buffer.from(`${t.sid}:${t.token}`).toString("base64")}`, "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({ To: `+${waNumber(phone)}`, From: t.from, Body: m.body }),
        });
        const body = (await res.json().catch(() => ({}))) as { sid?: string; message?: string };
        if (res.ok) {
          status = "sent";
          providerId = body.sid;
        } else {
          status = "failed";
          error = body.message ?? `Twilio returned ${res.status}`;
        }
      }
    }
  }

  const conv = await db.conversation.upsert({
    where: { workspaceId_contactId_channel: { workspaceId: ctx.workspace.id, contactId: contact.id, channel: m.channel } },
    create: { workspaceId: ctx.workspace.id, contactId: contact.id, channel: m.channel },
    update: { lastMessageAt: new Date() },
  });
  const msg = await db.message.create({
    data: { workspaceId: ctx.workspace.id, conversationId: conv.id, contactId: contact.id, requestId: m.requestId ?? null, channel: m.channel, subject: m.subject, body: m.body, status, provider, providerId, error, sentAt: status === "failed" ? null : new Date() },
  });

  if (status !== "failed") {
    await db.contact.update({ where: { id: contact.id }, data: { lastContactedAt: new Date() } });
    if (m.requestId) {
      const req = await db.reviewRequest.findUnique({ where: { id: m.requestId } });
      if (req) {
        const first = !req.sentAt;
        const days = m.campaignFollowUps ?? [3, 7];
        const nextIdx = first ? 0 : req.followUpCount;
        await db.reviewRequest.update({
          where: { id: req.id },
          data: {
            stage: forward(req.stage, "sent"),
            sentAt: req.sentAt ?? new Date(),
            channel: m.channel,
            followUpCount: first ? 0 : { increment: 1 },
            nextFollowUpAt: days[nextIdx] != null ? new Date(Date.now() + (days[nextIdx] - (nextIdx ? days[nextIdx - 1] : 0)) * 86400000) : null,
          },
        });
        await db.contact.update({ where: { id: contact.id }, data: { reviewStatus: forward(contact.reviewStatus, "sent") } });
        await db.reviewEvent.create({ data: { workspaceId: ctx.workspace.id, requestId: req.id, type: "sent", data: { channel: m.channel, status, followUp: !first } } });
      }
    }
    await activity(ctx.workspace.id, ctx.user.name, "sent", "message", msg.id, `${m.channel === "whatsapp" ? "Prepared WhatsApp message" : status === "test" ? `Test-mode ${m.channel} (not delivered)` : `Sent ${m.channel}`} to ${contact.firstName}`);
  }
  return { ok: status !== "failed", status, error, waUrl, messageId: msg.id };
}
