import Papa from "papaparse";
import { getCtx } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import type { ReportData } from "@/lib/server/reports";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await getCtx();
  const { id } = await params;
  const r = await db.report.findFirst({ where: { id, workspaceId: ctx.workspace.id } });
  if (!r) return new Response("Not found", { status: 404 });
  const d = r.data as unknown as ReportData;
  const parts = [Papa.unparse([["Report", d.title], ["Period", d.period], ["Demo data", d.demo ? "yes" : "no"]]), Papa.unparse([["Metric", "Value"], ...d.kpis.map((k) => [k.label, k.value])]), ...d.tables.map((t) => `${t.title}\n${Papa.unparse([t.columns, ...t.rows])}`), Papa.unparse([["Sources"], ...d.sources.map((s) => [s]), ["Limitations"], ...d.limitations.map((s) => [s])])];
  const name = `${d.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${r.periodEnd.toISOString().slice(0, 10)}.csv`;
  return new Response(parts.join("\n\n"), { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="${name}"`, "cache-control": "no-store" } });
}
