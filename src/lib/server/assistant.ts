import "server-only";
import { aiMetrics } from "./ai-metrics";
import type { Ctx } from "./auth";
import { db } from "./db";
import { reputationMetrics } from "./metrics";

export type PlanItem = { title: string; why: string; href: string; priority: "high" | "normal" };

/** Snapshot of workspace facts the assistant may use. Nothing outside this is known to it. */
export async function workspaceFacts(ctx: Ctx) {
  const W = { workspaceId: ctx.workspace.id, ...ctx.demo };
  const [m, a, unresponded, readyContacts, openTasks, pendingTestimonials, unverifiedListings] = await Promise.all([
    reputationMetrics(ctx),
    aiMetrics(ctx),
    db.review.count({ where: { ...W, deletedAt: null, responses: { none: {} } } }),
    db.contact.count({ where: { ...W, deletedAt: null, optedOut: false, status: "completed", reviewStatus: "eligible" } }),
    db.task.count({ where: { ...W, status: { not: "done" } } }),
    db.testimonial.count({ where: { ...W, status: "pending" } }),
    db.businessListing.findMany({ where: { workspaceId: ctx.workspace.id, verification: "verification_required" }, include: { platform: true }, orderBy: { priority: "asc" }, take: 5 }),
  ]);
  return { m, a, unresponded, readyContacts, openTasks, pendingTestimonials, unverifiedListings, demo: ctx.workspace.demoMode, testMode: ctx.workspace.testMode };
}

/** Deterministic weekly plan built from the facts. Works without any AI provider. */
export function weeklyPlan(f: Awaited<ReturnType<typeof workspaceFacts>>): PlanItem[] {
  const p: PlanItem[] = [];
  if (f.m.feedbackNeg) p.push({ title: `Reply to ${f.m.feedbackNeg} negative private feedback item(s)`, why: "Unhappy customers who get a fast, personal reply often stay customers. Every customer can still leave a public review.", href: "/feedback", priority: "high" });
  if (f.unresponded) p.push({ title: `Respond to ${f.unresponded} review(s) without a reply`, why: "Replies show prospects the team is attentive, and keep the conversation honest.", href: "/inbox", priority: "high" });
  if (f.readyContacts) p.push({ title: `Ask ${f.readyContacts} completed customer(s) for a review`, why: "Customers with a finished project who have not been asked yet.", href: "/requests", priority: "high" });
  if (f.m.followUps) p.push({ title: `Handle ${f.m.followUps} follow-up(s) due`, why: "Respect the follow-up limit and stop after the customer declines or opts out.", href: "/follow-ups", priority: "normal" });
  for (const l of f.unverifiedListings.slice(0, 3)) p.push({ title: `Verify or create the ${l.platform.name.replace(/ profile$/i, "")} profile`, why: "Unverified profiles cannot be linked from review pages or schema.", href: `/listings/${l.id}`, priority: "normal" });
  if (f.pendingTestimonials) p.push({ title: `Review ${f.pendingTestimonials} pending testimonial(s)`, why: "Publish only with the customer's recorded consent.", href: "/testimonials", priority: "normal" });
  if (f.a.unmeasured.length) p.push({ title: `Measure 10 of ${f.a.unmeasured.length} unmeasured AI prompts`, why: "Visibility can only be improved once it is measured.", href: "/keywords", priority: "normal" });
  if (f.a.missing.length) p.push({ title: `Plan content for ${Math.min(3, f.a.missing.length)} prompts where you are not mentioned`, why: "Answer pages and case studies give AI assistants something accurate to cite.", href: "/content", priority: "normal" });
  if (!p.length) p.push({ title: "Everything is up to date", why: "Record new reviews, mentions or measurements as they happen.", href: "/", priority: "normal" });
  return p;
}

export function factsText(f: Awaited<ReturnType<typeof workspaceFacts>>) {
  return JSON.stringify({
    reviews_total: f.m.totalReviews, avg_rating: f.m.totalReviews ? f.m.avgRating : null, reviews_this_month: f.m.thisMonth, reviews_last_month: f.m.lastMonth, verified_reviews: f.m.verifiedReviews,
    requests_sent: f.m.sent, request_to_verified_pct: f.m.conversion, pending_requests: f.m.pending, follow_ups_due: f.m.followUps, negative_feedback_open: f.m.feedbackNeg, reviews_without_reply: f.unresponded,
    listings_active: f.m.activeListings, listings_total: f.m.totalListings, listings_need_verification: f.m.verificationRequired, mentions: f.m.mentions, live_verified_backlinks: f.m.backlinks,
    ai_mention_rate_pct: f.a.rate, ai_measurements: f.a.measurements, ai_prompts_unmeasured: f.a.unmeasured.length, ai_prompts_not_mentioned: f.a.missing.slice(0, 10).map((x) => x.prompt), top_cited_domains: f.a.topDomains.slice(0, 8),
    reviews_by_platform: f.m.byPlatform, demo_data_included: f.demo, test_mode: f.testMode,
  });
}

export const ASSISTANT_RULES = `You are Authority Intelligence inside MADVERT Authority OS for MADVERT LABS, a digital marketing agency in Karachi, Pakistan.
Use ONLY the workspace facts provided. If a figure is not in the facts, say it is not tracked yet and how to start tracking it.
Never invent reviews, ratings, rankings, competitor numbers, customer names or URLs. Never suggest fake reviews, review gating, incentives for positive reviews, impersonation, spam or fake mentions.
AI measurement figures describe recorded checks only; they are not rankings. If demo_data_included is true, warn that sample data is included.
Be concise, practical and specific. Use short paragraphs or numbered steps. No emojis. No em dashes.`;
