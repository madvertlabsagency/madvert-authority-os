import Link from "next/link";
import { ReportGenerator } from "@/components/reports/ReportGenerator";
import { Badge, DemoBadge, PageHeader, Section } from "@/components/ui";
import { can } from "@/lib/roles";
import { getCtx } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { REPORT_TYPES } from "@/lib/server/reports";

export const metadata = { title: "Reports" };

export default async function ReportsPage() {
  const ctx = await getCtx();
  const rs = await db.report.findMany({ where: { workspaceId: ctx.workspace.id, ...ctx.demo }, orderBy: { createdAt: "desc" }, take: 100 });
  return (
    <>
      <PageHeader eyebrow="Management" title="Reports" description="Every report states its period, sources and limitations. Download as PDF or CSV, or print." />
      {can(ctx.role, "intel.write") ? <ReportGenerator types={REPORT_TYPES.map((t) => ({ key: t.key, name: t.name }))} /> : null}
      <Section title="Generated reports" className="mt-5">
        <ul className="divide-y divide-line text-[0.86rem]">
          {rs.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
              <Link href={`/reports/${r.id}`} className="font-semibold hover:text-blue">{r.title}</Link>
              <span className="flex flex-wrap items-center gap-2 text-muted">{r.isDemo ? <DemoBadge /> : null}<Badge>{r.periodStart.toLocaleDateString("en-GB")} to {r.periodEnd.toLocaleDateString("en-GB")}</Badge>{r.createdBy} · {r.createdAt.toLocaleDateString("en-GB")}<a className="btn-ghost btn-sm" href={`/api/reports/${r.id}/pdf`}>PDF</a><a className="btn-ghost btn-sm" href={`/api/reports/${r.id}/csv`}>CSV</a></span>
            </li>
          ))}
          {!rs.length ? <li className="py-3 text-muted">No reports yet.</li> : null}
        </ul>
      </Section>
    </>
  );
}
