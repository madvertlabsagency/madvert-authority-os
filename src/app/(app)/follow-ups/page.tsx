import Link from "next/link";
import { Badge, DemoBadge, Empty, PageHeader, StatusBadge } from "@/components/ui";
import { stageLabel } from "@/lib/defaults";
import { getCtx } from "@/lib/server/auth";
import { db } from "@/lib/server/db";

export const metadata = { title: "Follow-Up Queue" };

export default async function FollowUpsPage() {
  const ctx = await getCtx();
  const now = new Date();
  const W = { workspaceId: ctx.workspace.id, ...ctx.demo };
  const [contacts, reqs] = await Promise.all([
    db.contact.findMany({ where: { ...W, deletedAt: null, optedOut: false, OR: [{ nextFollowUpAt: { not: null } }, { reviewStatus: "follow_up" }] }, orderBy: { nextFollowUpAt: { sort: "asc", nulls: "last" } }, take: 200 }),
    db.reviewRequest.findMany({ where: { ...W, nextFollowUpAt: { not: null } }, include: { contact: true, campaign: true }, orderBy: { nextFollowUpAt: "asc" }, take: 200 }),
  ]);
  const when = (d: Date | null) => (!d ? <Badge>No date</Badge> : d < now ? <Badge tone="red">Overdue · {d.toLocaleDateString("en-GB")}</Badge> : d.getTime() - now.getTime() < 86400000 ? <Badge tone="amber">Today</Badge> : <span className="text-muted">{d.toLocaleDateString("en-GB")}</span>);
  return (
    <>
      <PageHeader eyebrow="Customer Management" title="Follow-Up Queue" description="Customers due for a personal follow-up, and automatic campaign reminders that are scheduled." />
      <div className="grid gap-5 xl:grid-cols-2">
        <section className="card overflow-x-auto">
          <h2 className="h-display border-b border-line px-4 py-3 text-[1rem]">Personal follow-ups ({contacts.length})</h2>
          {contacts.length ? (
            <table className="table"><thead><tr><th>Customer</th><th>Stage</th><th>Due</th></tr></thead><tbody>
              {contacts.map((c) => <tr key={c.id}><td><Link href={`/contacts/${c.id}`} className="font-semibold hover:text-blue">{c.firstName} {c.lastName}</Link> {c.isDemo ? <DemoBadge /> : null}</td><td><StatusBadge value={c.reviewStatus} label={stageLabel(c.reviewStatus)} /></td><td>{when(c.nextFollowUpAt)}</td></tr>)}
            </tbody></table>
          ) : <div className="p-5"><Empty title="Nothing due" /></div>}
        </section>
        <section className="card overflow-x-auto">
          <h2 className="h-display border-b border-line px-4 py-3 text-[1rem]">Scheduled reminders ({reqs.length})</h2>
          {reqs.length ? (
            <table className="table"><thead><tr><th>Customer</th><th>Campaign</th><th>Reminders sent</th><th>Next</th></tr></thead><tbody>
              {reqs.map((r) => <tr key={r.id}><td><Link href={`/contacts/${r.contactId}`} className="font-semibold hover:text-blue">{r.contact.firstName} {r.contact.lastName}</Link></td><td className="text-muted">{r.campaign?.name ?? "Direct"}</td><td className="num">{r.followUpCount}</td><td>{when(r.nextFollowUpAt)}</td></tr>)}
            </tbody></table>
          ) : <div className="p-5"><Empty title="No reminders scheduled" /></div>}
        </section>
      </div>
    </>
  );
}
