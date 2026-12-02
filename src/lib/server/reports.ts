import "server-only";
import { PIPELINE_STAGES } from "../defaults";
import { platformLabel } from "../platforms";
import { aiMetrics } from "./ai-metrics";
import type { Ctx } from "./auth";
import { db } from "./db";
import { reputationMetrics } from "./metrics";

export const REPORT_TYPES = [
  { key: "weekly", name: "Weekly Reputation" },
  { key: "monthly", name: "Monthly Authority" },
  { key: "campaign", name: "Review Campaigns" },
  { key: "listings", name: "Listings & Citations" },
  { key: "ai", name: "AI Visibility" },
  { key: "mentions", name: "Brand Mentions & Backlinks" },
  { key: "competitors", name: "Competitor Comparison" },
  { key: "pr", name: "PR Pipeline" },
  { key: "executive", name: "Executive Summary" },
] as const;
export type ReportType = (typeof REPORT_TYPES)[number]["key"];

export type Kpi = { label: string; value: string };
export type Table = { title: string; columns: string[]; rows: (string | number)[][] };
export type ReportData = { title: string; period: string; demo: boolean; summary: string[]; kpis: Kpi[]; tables: Table[]; sources: string[]; limitations: string[] };

const d = (x: Date) => x.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
const n = (v: number | null | undefined, suf = "") => (v == null ? "No data" : `${v}${suf}`);

/** Builds a report only from records in the workspace. Missing data is shown as "No data", never estimated. */
export async function buildReport(ctx: Ctx, type: ReportType, from: Date, to: Date): Promise<ReportData> {
  const W = { workspaceId: ctx.workspace.id, ...ctx.demo };
  const range = { gte: from, lte: to };
  const meta = REPORT_TYPES.find((t) => t.key === type)!;
  const base: ReportData = { title: `${meta.name} Report`, period: `${d(from)} to ${d(to)}`, demo: ctx.workspace.demoMode, summary: [], kpis: [], tables: [], sources: [], limitations: [] };
  if (ctx.workspace.demoMode) base.limitations.push("Demo Mode was on: this report includes sample records marked as demo. Do not share it as real results.");

  const rep = async () => {
    const m = await reputationMetrics(ctx, { from, to });
    base.kpis.push({ label: "Reviews in period", value: String(m.totalReviews) }, { label: "Average rating", value: m.totalReviews ? m.avgRating.toFixed(2) : "No data" }, { label: "Verified reviews", value: String(m.verifiedReviews) }, { label: "Requests sent", value: String(m.sent) }, { label: "Request to verified review", value: `${m.conversion}%` }, { label: "Platform link clicks", value: String(m.platformClicks) });
    base.tables.push({ title: "Reviews by platform", columns: ["Platform", "Reviews"], rows: m.byPlatform.map((p) => [platformLabel(p.platform), p.count]) });
    base.tables.push({ title: "Request funnel", columns: ["Step", "Count"], rows: m.funnel.map((f) => [f.step, f.value]) });
    base.sources.push("Reviews recorded in the Review Inbox (imported, synced or entered manually)", "Review requests and portal events recorded by Authority OS");
    base.limitations.push("Opening a review platform link is not proof a review was published; only reviews marked verified count as verified.");
    return m;
  };

  if (type === "weekly" || type === "monthly" || type === "executive") {
    const m = await rep();
    const fb = await db.customerFeedback.count({ where: { ...W, createdAt: range } });
    const t = await db.testimonial.count({ where: { ...W, createdAt: range } });
    base.kpis.push({ label: "Private feedback received", value: String(fb) }, { label: "Testimonials received", value: String(t) });
    base.summary.push(`${m.totalReviews} review(s) recorded in the period${m.totalReviews ? ` with an average rating of ${m.avgRating.toFixed(2)}` : ""}.`, `${m.sent} review request(s) sent; ${m.conversion}% reached a verified review.`);
    if (m.feedbackNeg) base.summary.push(`${m.feedbackNeg} negative private feedback item(s) are still open.`);
  }
  if (type === "monthly" || type === "executive" || type === "listings") {
    const ls = await db.businessListing.findMany({ where: { workspaceId: ctx.workspace.id }, include: { platform: true }, orderBy: { priority: "asc" } });
    const active = ls.filter((l) => l.status === "active").length;
    base.kpis.push({ label: "Active listings", value: `${active} of ${ls.length}` }, { label: "Need verification", value: String(ls.filter((l) => l.verification === "verification_required").length) });
    if (type === "listings") base.tables.push({ title: "Listings", columns: ["Platform", "Status", "Verification", "Completion"], rows: ls.map((l) => [l.platform.name, l.status, l.verification, `${l.completion}%`]) });
    base.sources.push("Listing records and manual verification checks");
    base.summary.push(`${active} listing(s) active; ${ls.filter((l) => l.verification === "verification_required").length} still need verification.`);
  }
  if (type === "campaign") {
    const cs = await db.reviewCampaign.findMany({ where: { ...W, createdAt: range }, include: { _count: { select: { members: true } } } });
    const rows: (string | number)[][] = [];
    for (const c of cs) {
      const reqs = await db.reviewRequest.findMany({ where: { campaignId: c.id }, select: { stage: true } });
      rows.push([c.name, c.channel, c.status, c._count.members, reqs.length, reqs.filter((r) => ["verified", "completed"].includes(r.stage)).length]);
    }
    base.kpis.push({ label: "Campaigns", value: String(cs.length) });
    base.tables.push({ title: "Campaigns", columns: ["Campaign", "Channel", "Status", "Customers", "Requests", "Verified"], rows });
    const stages = await db.reviewRequest.groupBy({ by: ["stage"], where: { ...W, createdAt: range }, _count: true });
    base.tables.push({ title: "Requests by stage", columns: ["Stage", "Requests"], rows: PIPELINE_STAGES.map((s) => [s.label, stages.find((x) => x.stage === s.key)?._count ?? 0]) });
    base.sources.push("Campaign and request records");
  }
  if (type === "ai" || type === "executive" || type === "monthly") {
    const a = await aiMetrics(ctx);
    base.kpis.push({ label: "AI mention rate", value: n(a.rate, "%") }, { label: "AI measurements", value: String(a.measurements) });
    if (type === "ai") {
      base.tables.push({ title: "Mention rate by platform", columns: ["Platform", "Measurements", "Mention rate"], rows: a.byPlatform.map((p) => [p.platform, p.measurements, `${p.rate}%`]) });
      base.tables.push({ title: "Most cited sources", columns: ["Domain", "Citations"], rows: a.topDomains.slice(0, 15).map((x) => [x.domain, x.count]) });
      base.tables.push({ title: "Prompts without a mention", columns: ["Prompt"], rows: a.missing.slice(0, 20).map((p) => [p.prompt]) });
    }
    base.sources.push("AI measurements recorded manually in consumer apps or through model APIs");
    base.limitations.push("AI answers vary by user, location and time. API responses are not consumer search results, and nothing here is a ranking.");
    if (a.rate != null) base.summary.push(`MADVERT LABS was mentioned in ${a.rate}% of ${a.measurements} recorded AI answers.`);
  }
  if (type === "mentions" || type === "executive") {
    const [ms, bl] = await Promise.all([db.brandMention.findMany({ where: { ...W, createdAt: range }, orderBy: { createdAt: "desc" } }), db.backlink.findMany({ where: { ...W, status: "live" } })]);
    base.kpis.push({ label: "Mentions recorded", value: String(ms.length) }, { label: "Live verified backlinks", value: String(bl.filter((b) => b.lastVerifiedAt).length) });
    if (type === "mentions") {
      base.tables.push({ title: "Mentions", columns: ["Source", "Category", "Linked", "Verification"], rows: ms.map((m) => [m.sourceName, m.category ?? "-", m.linked ? "Yes" : "No", m.verification]) });
      base.tables.push({ title: "Live backlinks", columns: ["Referring domain", "Rel", "Last verified"], rows: bl.map((b) => [b.referringDomain, b.rel, b.lastVerifiedAt ? d(b.lastVerifiedAt) : "Not verified"]) });
    }
    base.sources.push("Mentions and backlinks recorded by the team or imported from connected tools");
  }
  if (type === "competitors") {
    const cs = await db.competitor.findMany({ where: W, include: { measurements: { orderBy: { measuredAt: "desc" } } } });
    const metrics = ["reviews", "avg_rating", "listings", "mentions", "referring_domains"];
    base.tables.push({ title: "Competitors (latest recorded value)", columns: ["Competitor", ...metrics.map((m) => m.replace("_", " "))], rows: cs.map((c) => [c.name, ...metrics.map((m) => { const x = c.measurements.find((y) => y.metric === m); return x ? Number(x.value) : "Not recorded"; })]) });
    base.sources.push("Competitor values recorded by the team, each with its own source and date");
    base.limitations.push("Competitor figures are only what was checked and recorded; nothing is estimated.");
  }
  if (type === "pr") {
    const ps = await db.prOpportunity.findMany({ where: W, orderBy: { createdAt: "desc" } });
    base.kpis.push({ label: "Opportunities", value: String(ps.length) }, { label: "Published", value: String(ps.filter((p) => p.status === "published").length) });
    base.tables.push({ title: "PR pipeline", columns: ["Opportunity", "Type", "Outlet", "Status"], rows: ps.map((p) => [p.title, p.type, p.outlet ?? "-", p.status]) });
    base.sources.push("PR opportunities recorded by the team");
  }
  base.sources = [...new Set(base.sources)];
  base.limitations = [...new Set(base.limitations)];
  return base;
}
