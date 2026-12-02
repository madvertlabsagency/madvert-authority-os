import { z } from "zod";
import { db } from "@/lib/server/db";
import { activity } from "@/lib/server/log";
import { resolveToken } from "@/lib/server/portal";
import { setStage } from "@/lib/server/requests";

/** Customer stops all review messages from this business. */
export async function POST(req: Request) {
  const parsed = z.object({ token: z.string().max(80) }).safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return Response.json({ error: "Invalid" }, { status: 400 });
  const r = await resolveToken(parsed.data.token);
  if (!r || r.expired) return Response.json({ error: "Link not valid" }, { status: 404 });
  await db.contact.update({ where: { id: r.req.contactId }, data: { optedOut: true, optedOutAt: new Date() } });
  for (const channel of ["whatsapp", "email", "sms"]) await db.communicationConsent.create({ data: { contactId: r.req.contactId, channel, granted: false, source: "portal", note: "Opted out from review page" } });
  await setStage(r.req.workspaceId, r.req.id, "opted_out", "customer");
  await activity(r.req.workspaceId, "Customer", "opted_out", "contact", r.req.contactId, `${r.firstName} opted out of review messages`);
  return Response.json({ ok: true });
}
