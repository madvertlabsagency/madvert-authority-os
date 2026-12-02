import { renderToBuffer } from "@react-pdf/renderer";
import { getCtx } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { ReportPdf } from "@/lib/server/report-pdf";
import type { ReportData } from "@/lib/server/reports";

export const runtime = "nodejs";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await getCtx();
  const { id } = await params;
  const r = await db.report.findFirst({ where: { id, workspaceId: ctx.workspace.id } });
  if (!r) return new Response("Not found", { status: 404 });
  const d = r.data as unknown as ReportData;
  const buf = await renderToBuffer(ReportPdf({ r: d, workspace: ctx.workspace.name, createdBy: r.createdBy, createdAt: r.createdAt.toLocaleString("en-GB") }));
  const name = `${d.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${r.periodEnd.toISOString().slice(0, 10)}.pdf`;
  return new Response(new Uint8Array(buf), { headers: { "content-type": "application/pdf", "content-disposition": `attachment; filename="${name}"`, "cache-control": "no-store" } });
}
