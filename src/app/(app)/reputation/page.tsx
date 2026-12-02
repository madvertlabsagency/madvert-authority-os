import { BarsChart, DonutChart, TrendChart } from "@/components/charts";
import { StatCard } from "@/components/StatCard";
import { PageHeader, Section } from "@/components/ui";
import { platformLabel } from "@/lib/platforms";
import { getCtx } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { reputationMetrics } from "@/lib/server/metrics";

export const metadata = { title: "Reputation Overview" };

export default async function ReputationPage() {
  const ctx = await getCtx();
  const m = await reputationMetrics(ctx);
  const perPlatform = await db.review.groupBy({ by: ["platform"], where: { workspaceId: ctx.workspace.id, deletedAt: null, ...ctx.demo }, _avg: { rating: true }, _count: true });
  const listings = await db.businessListing.findMany({ where: { workspaceId: ctx.workspace.id, platform: { supportsReviews: true } }, include: { platform: true }, orderBy: { priority: "asc" } });
  return (
    <>
      <PageHeader eyebrow="Reputation" title="Reputation Overview" description="Ratings, volume and sentiment by platform." />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard accent label="Average rating" value={m.avgRating} decimals={2} hint={`${m.totalReviews} reviews`} />
        <StatCard label="Reviews this month" value={m.thisMonth} trend={m.growth} />
        <StatCard label="Verified reviews" value={m.verifiedReviews} />
        <StatCard label="Negative feedback open" value={m.feedbackNeg} href="/feedback?sentiment=negative" />
      </div>
      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        <Section title="Monthly reputation trend" className="lg:col-span-2">
          <TrendChart data={m.byMonth} x="month" y="reviews" y2="rating" />
        </Section>
        <Section title="Sentiment">
          <DonutChart data={m.sentiment} />
        </Section>
      </div>
      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <Section title="Rating by platform">
          <table className="table">
            <thead>
              <tr>
                <th>Platform</th>
                <th>Reviews</th>
                <th>Average</th>
              </tr>
            </thead>
            <tbody>
              {perPlatform.map((p) => (
                <tr key={p.platform}>
                  <td>{platformLabel(p.platform)}</td>
                  <td className="num">{p._count}</td>
                  <td className="num">{p._avg.rating ? Number(p._avg.rating).toFixed(2) : "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Section>
        <Section title="Ratings distribution">
          <BarsChart data={m.ratings} x="stars" y="count" color="#F5B942" label="Reviews" />
        </Section>
      </div>
      <Section title="Review-capable listings" description="Where customers can leave a public review. Add verified review links in Business Listings." className="mt-5">
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {listings.map((l) => (
            <a key={l.id} href={`/listings/${l.id}`} className="flex items-center justify-between rounded-xl border border-line bg-elev/40 px-3 py-2.5 text-[0.84rem] hover:border-blue/40">
              <span>{l.platform.name}</span>
              <span className={l.reviewUrl ? "text-emerald" : "text-faint"}>{l.reviewUrl ? "Review link set" : "No review link"}</span>
            </a>
          ))}
        </div>
      </Section>
    </>
  );
}
