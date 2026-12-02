import { z } from "zod";
import { recordEvent } from "@/lib/server/portal";
import { portalContext } from "../_shared";

const schema = z.object({ token: z.string().max(80).optional(), pageId: z.string().max(40).optional(), type: z.enum(["portal_visit", "platform_click", "copy_review"]), platform: z.string().max(40).optional() });

export async function POST(req: Request) {
  const parsed = schema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return Response.json({ error: "Invalid event" }, { status: 400 });
  const ctx = await portalContext(parsed.data);
  if ("error" in ctx) return Response.json({ error: ctx.error }, { status: ctx.status });
  await recordEvent(ctx.workspaceId, ctx.requestId, parsed.data.type, { platform: parsed.data.platform, pageId: ctx.pageId });
  return Response.json({ ok: true });
}
