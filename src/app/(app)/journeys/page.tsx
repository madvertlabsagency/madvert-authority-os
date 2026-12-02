import Link from "next/link";
import { PageHeader, Section, StatusBadge } from "@/components/ui";
import { PIPELINE_STAGES } from "@/lib/defaults";
import { getCtx } from "@/lib/server/auth";
import { db } from "@/lib/server/db";

export const metadata = { title: "Customer Journeys" };

export default async function JourneysPage() {
  const ctx = await getCtx();
  const [counts, autos] = await Promise.all([
    db.contact.groupBy({ by: ["reviewStatus"], where: { workspaceId: ctx.workspace.id, deletedAt: null, ...ctx.demo }, _count: true }),
    db.automation.findMany({ where: { workspaceId: ctx.workspace.id, ...ctx.demo }, include: { steps: { orderBy: { position: "asc" } } } }),
  ]);
  const n = (k: string) => counts.find((c) => c.reviewStatus === k)?._count ?? 0;
  const max = Math.max(1, ...counts.map((c) => c._count));
  return (
    <>
      <PageHeader eyebrow="Customer Management" title="Customer Journeys" description="Where customers are in the review journey, and the automated paths that move them." />
      <Section title="Journey map">
        <ol className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
          {PIPELINE_STAGES.map((s, i) => (
            <li key={s.key}>
              <Link href={`/contacts?reviewStatus=${s.key}`} className="block rounded-xl border border-line bg-elev/50 p-3 transition hover:border-blue/40">
                <p className="text-[0.68rem] text-faint">Step {i + 1}</p>
                <p className="text-[0.8rem] font-semibold">{s.label}</p>
                <p className="num mt-1 text-[1.4rem] font-extrabold">{n(s.key)}</p>
                <div className="mt-1 h-1.5 rounded-full bg-bg-2"><div className="h-full rounded-full bg-grad" style={{ width: `${(n(s.key) / max) * 100}%` }} /></div>
              </Link>
            </li>
          ))}
        </ol>
      </Section>
      <Section title="Automated journeys" className="mt-5" actions={<Link href="/automations" className="text-[0.8rem] text-blue">Automation Builder</Link>}>
        <ul className="space-y-3">
          {autos.map((a) => (
            <li key={a.id} className="rounded-xl border border-line p-3">
              <div className="mb-2 flex items-center justify-between"><Link href={`/automations/${a.id}`} className="font-semibold hover:text-blue">{a.name}</Link><StatusBadge value={a.active ? "active" : "paused"} label={a.active ? "Active" : "Off"} /></div>
              <div className="flex flex-wrap items-center gap-1.5 text-[0.74rem]">
                <span className="chip border-blue/40 bg-blue/10 text-blue">{a.trigger.replace(/_/g, " ")}</span>
                {a.steps.map((s) => <span key={s.id} className="chip border-line-strong bg-elev text-muted">→ {s.type.replace(/_/g, " ")}{s.type === "wait" ? ` ${(s.config as { days?: number }).days ?? 0}d` : ""}</span>)}
              </div>
            </li>
          ))}
        </ul>
      </Section>
    </>
  );
}
