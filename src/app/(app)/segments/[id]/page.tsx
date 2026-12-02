import Link from "next/link";
import { notFound } from "next/navigation";
import { SegmentFilters } from "@/components/contacts/SegmentFilters";
import { PageHeader, StatusBadge } from "@/components/ui";
import { stageLabel } from "@/lib/defaults";
import { can } from "@/lib/roles";
import { getCtx } from "@/lib/server/auth";
import { db } from "@/lib/server/db";

export default async function SegmentPage({ params }: { params: Promise<{ id: string }> }) {
  const ctx = await getCtx();
  const { id } = await params;
  const s = await db.segment.findFirst({ where: { id, workspaceId: ctx.workspace.id } });
  if (!s) notFound();
  const f = (s.filters ?? {}) as { status?: string; reviewStatus?: string; channel?: string; tags?: string[] };
  const where = { workspaceId: ctx.workspace.id, ...ctx.demo, deletedAt: null, optedOut: false, ...(f.status ? { status: f.status } : {}), ...(f.reviewStatus ? { reviewStatus: f.reviewStatus } : {}), ...(f.channel ? { preferredChannel: f.channel } : {}), ...(f.tags?.length ? { tags: { hasSome: f.tags } } : {}) };
  const [count, rows] = await Promise.all([db.contact.count({ where }), db.contact.findMany({ where, take: 100, orderBy: { createdAt: "desc" }, include: { company: { select: { name: true } } } })]);
  return (
    <>
      <PageHeader eyebrow="Segment" title={s.name} description={`${count} customer(s) match. Opted-out customers are always excluded.`} actions={<><Link href="/segments" className="btn-secondary">All segments</Link><Link href="/campaigns/new" className="btn-primary">Use in a campaign</Link></>} />
      <SegmentFilters id={s.id} initial={f} canWrite={can(ctx.role, "records.write")} />
      <div className="card mt-5 overflow-x-auto">
        <table className="table">
          <thead><tr><th>Name</th><th>Company</th><th>Status</th><th>Review status</th><th>Channel</th></tr></thead>
          <tbody>
            {rows.map((c) => <tr key={c.id}><td><Link href={`/contacts/${c.id}`} className="font-semibold hover:text-blue">{c.firstName} {c.lastName}</Link></td><td>{c.company?.name ?? "-"}</td><td><StatusBadge value={c.status} /></td><td>{stageLabel(c.reviewStatus)}</td><td>{c.preferredChannel}</td></tr>)}
            {!rows.length ? <tr><td colSpan={5} className="text-muted">No matching customers.</td></tr> : null}
          </tbody>
        </table>
      </div>
    </>
  );
}
