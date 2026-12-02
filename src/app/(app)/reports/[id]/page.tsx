import Link from "next/link";
import { notFound } from "next/navigation";
import { PrintButton } from "@/components/reports/PrintButton";
import { ReportView } from "@/components/reports/ReportView";
import { getCtx } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import type { ReportData } from "@/lib/server/reports";

export default async function ReportPage({ params }: { params: Promise<{ id: string }> }) {
  const ctx = await getCtx();
  const { id } = await params;
  const r = await db.report.findFirst({ where: { id, workspaceId: ctx.workspace.id } });
  if (!r) notFound();
  return (
    <>
      <div className="mb-5 flex flex-wrap justify-between gap-2 print:hidden">
        <Link href="/reports" className="btn-ghost">All reports</Link>
        <div className="flex gap-2"><PrintButton /><a className="btn-secondary" href={`/api/reports/${r.id}/csv`}>CSV</a><a className="btn-primary" href={`/api/reports/${r.id}/pdf`}>Download PDF</a></div>
      </div>
      <ReportView r={r.data as unknown as ReportData} workspace={ctx.workspace.name} createdBy={r.createdBy} createdAt={r.createdAt.toLocaleString("en-GB")} />
    </>
  );
}
