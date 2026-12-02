import { tick } from "@/lib/server/automation";

/** Vercel Cron (see vercel.json). Requires Authorization: Bearer CRON_SECRET. */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return new Response("Unauthorized", { status: 401 });
  const result = await tick();
  return Response.json({ ok: true, ...result, at: new Date().toISOString() });
}
