import { db } from "@/lib/server/db";
import { getFile } from "@/lib/server/storage";

/** Public media only for approved testimonials with website permission. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const t = await db.testimonial.findFirst({ where: { id, status: "approved", consents: { some: { scope: "website", granted: true } } }, include: { files: true } });
  const f = t?.files.find((x) => x.kind === "video" || x.kind === "audio");
  if (!f) return new Response("Not found", { status: 404 });
  const data = await getFile(f.storageKey);
  if (!data) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(data), { headers: { "content-type": f.mime, "cache-control": "public, max-age=3600" } });
}
