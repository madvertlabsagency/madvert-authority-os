import { z } from "zod";
import { db } from "@/lib/server/db";
import { notify } from "@/lib/server/log";
import { recordEvent } from "@/lib/server/portal";
import { portalContext } from "../_shared";

const schema = z.object({
  token: z.string().max(80).optional(),
  pageId: z.string().max(40).optional(),
  rating: z.number().int().min(1).max(5).nullable().optional(),
  body: z.string().trim().min(2, "Please write a few words.").max(5000),
  name: z.string().trim().max(120).optional(),
  website: z.string().max(0).optional(), // honeypot: must stay empty
});

const sentimentOf = (rating: number | null | undefined, text: string) => {
  if (rating != null) return rating >= 4 ? "positive" : rating === 3 ? "neutral" : "negative";
  return /(bad|poor|slow|disappoint|terrible|worst|late|unhappy)/i.test(text) ? "negative" : "neutral";
};

export async function POST(req: Request) {
  const parsed = schema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return Response.json({ error: parsed.error.issues[0]?.message ?? "Invalid feedback" }, { status: 400 });
  const ctx = await portalContext(parsed.data);
  if ("error" in ctx) return Response.json({ error: ctx.error }, { status: ctx.status });
  const sentiment = sentimentOf(parsed.data.rating, parsed.data.body);
  await db.customerFeedback.create({ data: { workspaceId: ctx.workspaceId, contactId: ctx.contactId, requestId: ctx.requestId, rating: parsed.data.rating ?? null, body: parsed.data.body, sentiment } });
  await recordEvent(ctx.workspaceId, ctx.requestId, "feedback", { rating: parsed.data.rating });
  await notify(ctx.workspaceId, sentiment === "negative" ? "feedback_negative" : "feedback", sentiment === "negative" ? "Negative feedback needs attention" : "New feedback received", `${ctx.name ?? parsed.data.name ?? "A customer"}: ${parsed.data.body.slice(0, 120)}`, "/feedback");
  return Response.json({ ok: true });
}
