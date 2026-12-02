import { getCtx } from "@/lib/server/auth";
import { exportCsv, getResource } from "@/lib/server/resource-engine";

export async function GET(req: Request, { params }: { params: Promise<{ resource: string }> }) {
  const ctx = await getCtx();
  const { resource } = await params;
  let r;
  try {
    r = getResource(resource);
  } catch {
    return new Response("Not found", { status: 404 });
  }
  const sp = new URL(req.url).searchParams;
  const filters: Record<string, string> = {};
  for (const f of r.fields) if (sp.get(f.key)) filters[f.key] = sp.get(f.key)!;
  const csv = await exportCsv(r, ctx, { q: sp.get("q") ?? undefined, filters });
  return new Response(csv, { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="${r.key}-${new Date().toISOString().slice(0, 10)}.csv"` } });
}
