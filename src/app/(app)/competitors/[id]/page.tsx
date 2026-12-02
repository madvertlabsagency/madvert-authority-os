import Link from "next/link";
import { notFound } from "next/navigation";
import { CompetitorMetricForm } from "@/components/intel/CompetitorMetricForm";
import { DemoBadge, LinkOut, Notice, PageHeader, Section } from "@/components/ui";
import { can } from "@/lib/roles";
import { getCtx } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { reputationMetrics } from "@/lib/server/metrics";

const LABEL: Record<string, string> = { reviews: "Public reviews", avg_rating: "Average rating", listings: "Active listings", mentions: "Brand mentions", ai_mentions: "AI mentions", referring_domains: "Referring domains", case_studies: "Case studies" };

export default async function CompetitorPage({ params }: { params: Promise<{ id: string }> }) {
  const ctx = await getCtx();
  const { id } = await params;
  const c = await db.competitor.findFirst({ where: { id, workspaceId: ctx.workspace.id }, include: { measurements: { where: ctx.demo, orderBy: { measuredAt: "desc" } } } });
  if (!c) notFound();
  const m = await reputationMetrics(ctx);
  const aiOurs = await db.aiMeasurement.count({ where: { workspaceId: ctx.workspace.id, ...ctx.demo, brandMentioned: true } });
  const aiTheirs = await db.aiMeasurement.count({ where: { workspaceId: ctx.workspace.id, ...ctx.demo, competitorsMentioned: { has: c.name } } });
  const ours: Record<string, number | null> = { reviews: m.totalReviews, avg_rating: m.totalReviews ? m.avgRating : null, listings: m.activeListings, mentions: m.mentions, ai_mentions: aiOurs, referring_domains: null, case_studies: null };
  const latest = new Map<string, (typeof c.measurements)[number]>();
  for (const x of c.measurements) if (!latest.has(x.metric)) latest.set(x.metric, x);
  return (
    <>
      <PageHeader eyebrow="Competitor" title={c.name} description={<span className="flex items-center gap-2"><LinkOut href={c.website} />{c.isDemo ? <DemoBadge /> : null}</span>} actions={<Link href="/competitors" className="btn-secondary">All competitors</Link>} />
      <Notice tone="amber">Competitor numbers are only what your team recorded, each with its source and date. Nothing is estimated. AI mentions for {c.name} ({aiTheirs}) are counted from your own measurements.</Notice>
      <Section title="Side by side" className="mt-5">
        <div className="overflow-x-auto">
          <table className="table">
            <thead><tr><th>Metric</th><th>MADVERT LABS</th><th>{c.name}</th><th>Source</th></tr></thead>
            <tbody>
              {Object.keys(LABEL).map((k) => {
                const t = latest.get(k);
                const theirs = k === "ai_mentions" ? aiTheirs : t ? Number(t.value) : null;
                return <tr key={k}><td>{LABEL[k]}</td><td className="num">{ours[k] ?? <span className="text-faint">Not tracked</span>}</td><td className="num">{theirs ?? <span className="text-faint">Not recorded</span>}</td><td className="text-[0.78rem] text-muted">{k === "ai_mentions" ? "Your AI measurements" : t ? `${t.source} · ${t.measuredAt.toLocaleDateString("en-GB")}` : "-"}</td></tr>;
              })}
            </tbody>
          </table>
        </div>
      </Section>
      {can(ctx.role, "intel.write") ? <div className="mt-5"><CompetitorMetricForm id={c.id} /></div> : null}
      <Section title="History" className="mt-5">
        <ul className="divide-y divide-line text-[0.84rem]">
          {c.measurements.map((x) => <li key={x.id} className="flex flex-wrap justify-between gap-2 py-2"><span>{LABEL[x.metric] ?? x.metric}: <b className="num">{Number(x.value)}</b></span><span className="text-muted">{x.source} · {x.measuredAt.toLocaleDateString("en-GB")}</span></li>)}
          {!c.measurements.length ? <li className="py-2 text-muted">Nothing recorded yet.</li> : null}
        </ul>
      </Section>
      {c.notes ? <Section title="Notes" className="mt-5"><p className="text-[0.86rem] whitespace-pre-line text-muted">{c.notes}</p></Section> : null}
    </>
  );
}
