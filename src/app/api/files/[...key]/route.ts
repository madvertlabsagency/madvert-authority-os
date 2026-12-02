import { getCtx } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { getFile } from "@/lib/server/storage";

/** Authenticated file access: only members of the workspace that owns the file. */
export async function GET(_req: Request, { params }: { params: Promise<{ key: string[] }> }) {
  const ctx = await getCtx();
  const key = (await params).key.join("/");
  if (!key.startsWith(`${ctx.workspace.id}/`)) return new Response("Not found", { status: 404 });
  const meta = await db.testimonialFile.findFirst({ where: { storageKey: key } });
  const data = await getFile(key);
  if (!data) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(data), { headers: { "content-type": meta?.mime ?? "application/octet-stream", "cache-control": "private, max-age=300" } });
}
