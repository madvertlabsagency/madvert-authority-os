import { createHmac } from "node:crypto";
import { open } from "./crypto";
import { db } from "./db";

export const WEBHOOK_EVENTS = ["review.created", "review.verified", "feedback.submitted", "testimonial.submitted", "request.stage_changed", "contact.created", "campaign.launched"] as const;

/** Posts a signed JSON event to every active webhook subscribed to it. Failures are recorded, never thrown. */
export async function dispatchWebhook(workspaceId: string, event: string, data: Record<string, unknown>) {
  const hooks = await db.webhook.findMany({ where: { workspaceId, active: true, events: { has: event } } });
  await Promise.all(
    hooks.map(async (h) => {
      const body = JSON.stringify({ event, sentAt: new Date().toISOString(), data });
      const sig = createHmac("sha256", open(h.secretEnc)).update(body).digest("hex");
      let status = 0;
      try {
        const r = await fetch(h.url, { method: "POST", headers: { "content-type": "application/json", "x-madvert-event": event, "x-madvert-signature": `sha256=${sig}` }, body, signal: AbortSignal.timeout(8000) });
        status = r.status;
      } catch {
        status = 0;
      }
      await db.webhook.update({ where: { id: h.id }, data: { lastStatus: status } });
    }),
  );
}
