import "server-only";
import type { Ctx } from "./auth";
import { db } from "./db";

const monthKey = (d: Date) => `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
export const lastMonths = (n: number) => {
  const out: string[] = [];
  const d = new Date();
  d.setUTCDate(1);
  for (let i = n - 1; i >= 0; i--) {
    const x = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - i, 1));
    out.push(monthKey(x));
  }
  return out;
};
export const monthLabel = (k: string) => new Date(`${k}-01T00:00:00Z`).toLocaleDateString("en-GB", { month: "short", timeZone: "UTC" });

/** Everything the Command Center and reports need, computed from database records only. */
export async function reputationMetrics(ctx: Ctx, range?: { from: Date; to: Date }) {
  const W = { workspaceId: ctx.workspace.id, ...ctx.demo };
  const now = new Date();
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const prevStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1));
  const dateFilter = range ? { gte: range.from, lte: range.to } : undefined;

  const reviews = await db.review.findMany({ where: { ...W, deletedAt: null, ...(dateFilter ? { publishedAt: dateFilter } : {}) }, select: { rating: true, platform: true, publishedAt: true, createdAt: true, sentiment: true, verification: true } });
  const rated = reviews.filter((r) => r.rating != null);
  const avg = rated.length ? rated.reduce((a, r) => a + Number(r.rating), 0) / rated.length : 0;
  const when = (r: { publishedAt: Date | null; createdAt: Date }) => r.publishedAt ?? r.createdAt;
  const thisMonth = reviews.filter((r) => when(r) >= monthStart).length;
  const lastMonth = reviews.filter((r) => when(r) >= prevStart && when(r) < monthStart).length;

  const months = lastMonths(12);
  const byMonth = months.map((m) => {
    const rs = reviews.filter((r) => monthKey(when(r)) === m);
    const rr = rs.filter((r) => r.rating != null);
    return { month: monthLabel(m), reviews: rs.length, rating: rr.length ? Math.round((rr.reduce((a, r) => a + Number(r.rating), 0) / rr.length) * 10) / 10 : null };
  });
  const platformCounts: Record<string, number> = {};
  for (const r of reviews) platformCounts[r.platform] = (platformCounts[r.platform] ?? 0) + 1;
  const byPlatform = Object.entries(platformCounts)
    .map(([platform, count]) => ({ platform, count }))
    .sort((a, b) => b.count - a.count);
  const ratings = [5, 4, 3, 2, 1].map((s) => ({ stars: `${s}★`, count: rated.filter((r) => Math.round(Number(r.rating)) === s).length }));
  const sentiment = ["positive", "neutral", "negative"].map((s) => ({ name: s, value: reviews.filter((r) => r.sentiment === s).length }));

  const reqs = await db.reviewRequest.findMany({ where: { ...W, ...(dateFilter ? { createdAt: dateFilter } : {}) }, select: { stage: true, sentAt: true, openedAt: true } });
  const sent = reqs.filter((r) => r.sentAt).length;
  const events = await db.reviewEvent.groupBy({ by: ["type"], where: { ...W, ...(dateFilter ? { createdAt: dateFilter } : {}) }, _count: true });
  const ev = (t: string) => events.find((e) => e.type === t)?._count ?? 0;
  const reached = (stages: string[]) => reqs.filter((r) => stages.includes(r.stage)).length;
  const after = { opened: ["opened", "visited", "feedback", "platform_opened", "awaiting_verification", "verified", "testimonial", "completed"], visited: ["visited", "feedback", "platform_opened", "awaiting_verification", "verified", "testimonial", "completed"], feedback: ["feedback", "platform_opened", "awaiting_verification", "verified", "testimonial", "completed"], platform: ["platform_opened", "awaiting_verification", "verified", "completed"], verified: ["verified", "completed"] };
  const funnel = [
    { step: "Sent", value: sent },
    { step: "Opened", value: reached(after.opened) },
    { step: "Portal visit", value: reached(after.visited) },
    { step: "Feedback", value: reached(after.feedback) },
    { step: "Platform opened", value: reached(after.platform) },
    { step: "Verified review", value: reached(after.verified) },
  ];
  const pending = reqs.filter((r) => ["scheduled", "sent", "opened", "visited", "feedback", "platform_opened", "awaiting_verification", "follow_up"].includes(r.stage)).length;
  const conversion = sent ? Math.round((reached(after.verified) / sent) * 1000) / 10 : 0;

  const [followUps, testimonials, campaigns, listings, mentions, backlinks, aiMeas, feedbackNeg] = await Promise.all([
    db.contact.count({ where: { ...W, deletedAt: null, optedOut: false, OR: [{ reviewStatus: "follow_up" }, { nextFollowUpAt: { lte: new Date(now.getTime() + 86400000) } }] } }),
    db.testimonial.count({ where: { ...W, status: "approved" } }),
    db.reviewCampaign.count({ where: { ...W, status: { in: ["active", "scheduled"] } } }),
    db.businessListing.findMany({ where: { workspaceId: ctx.workspace.id }, select: { status: true, completion: true, verification: true } }),
    db.brandMention.count({ where: W }),
    db.backlink.count({ where: { ...W, status: "live", lastVerifiedAt: { not: null } } }),
    db.aiMeasurement.findMany({ where: W, select: { brandMentioned: true, platform: true } }),
    db.customerFeedback.count({ where: { ...W, sentiment: "negative", status: "new" } }),
  ]);
  const activeListings = listings.filter((l) => l.status === "active").length;
  const pendingListings = listings.filter((l) => ["in_progress", "submitted", "awaiting_verification", "needs_updating"].includes(l.status)).length;
  const listingCompletion = listings.length ? Math.round(listings.reduce((a, l) => a + l.completion, 0) / listings.length) : 0;
  const aiRate = aiMeas.length ? Math.round((aiMeas.filter((m) => m.brandMentioned).length / aiMeas.length) * 1000) / 10 : null;

  return {
    totalReviews: reviews.length,
    thisMonth,
    lastMonth,
    growth: lastMonth ? Math.round(((thisMonth - lastMonth) / lastMonth) * 100) : thisMonth ? 100 : 0,
    avgRating: Math.round(avg * 100) / 100,
    verifiedReviews: reviews.filter((r) => r.verification !== "unverified").length,
    sent,
    conversion,
    pending,
    followUps,
    testimonials,
    campaigns,
    activeListings,
    pendingListings,
    totalListings: listings.length,
    listingCompletion,
    verificationRequired: listings.filter((l) => l.verification === "verification_required").length,
    mentions,
    backlinks,
    aiRate,
    aiMeasurements: aiMeas.length,
    feedbackNeg,
    byMonth,
    byPlatform,
    ratings,
    sentiment,
    funnel,
    platformClicks: ev("platform_click"),
  };
}
