import Link from "next/link";
import { AlertTriangle, ArrowRight, BadgeCheck, CalendarClock, Link2, ListChecks, Megaphone, MessageSquareWarning, Quote, Send, Sparkles, Star } from "lucide-react";
import { BarsChart, DonutChart, Funnel, TrendChart } from "@/components/charts";
import { Hero } from "@/components/Hero";
import { StatCard } from "@/components/StatCard";
import { Badge, DemoBadge, Notice, Section, Stars, StatusBadge } from "@/components/ui";
import { INTEGRATIONS } from "@/lib/defaults";
import { getCtx } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { reputationMetrics } from "@/lib/server/metrics";

export const metadata = { title: "Command Center" };

const PLATFORM_LABEL: Record<string, string> = { google_business: "Google", facebook: "Facebook", clutch: "Clutch", goodfirms: "GoodFirms", designrush: "DesignRush", trustpilot: "Trustpilot", the_manifest: "The Manifest" };

export default async function CommandCenter() {
  const ctx = await getCtx();
  const W = { workspaceId: ctx.workspace.id, ...ctx.demo };
  const [m, recent, activity, followUps, tasks, integrations, demoCount, flagged, negFeedback, needVerify] = await Promise.all([
    reputationMetrics(ctx),
    db.review.findMany({ where: { ...W, deletedAt: null }, orderBy: { publishedAt: { sort: "desc", nulls: "last" } }, take: 5 }),
    db.activityLog.findMany({ where: W, orderBy: { createdAt: "desc" }, take: 7 }),
    db.contact.findMany({ where: { ...W, deletedAt: null, optedOut: false, nextFollowUpAt: { not: null } }, orderBy: { nextFollowUpAt: "asc" }, take: 5 }),
    db.task.findMany({ where: { ...W, status: { not: "done" } }, orderBy: { dueAt: { sort: "asc", nulls: "last" } }, take: 5 }),
    db.integrationConfig.findMany({ where: { workspaceId: ctx.workspace.id } }),
    db.contact.count({ where: { workspaceId: ctx.workspace.id, isDemo: true } }),
    db.review.count({ where: { ...W, flagged: true, responseStatus: { not: "responded" } } }),
    db.customerFeedback.count({ where: { ...W, sentiment: "negative", status: "new" } }),
    db.businessListing.findMany({ where: { workspaceId: ctx.workspace.id, verification: "verification_required" }, include: { platform: true }, take: 4 }),
  ]);
  const first = ctx.user.name.split(" ")[0];
  const connected = integrations.filter((i) => i.status === "connected").length;

  const opportunities = [
    ...(negFeedback ? [{ icon: <MessageSquareWarning className="h-4 w-4 text-red" />, text: `${negFeedback} negative feedback item(s) waiting for a reply`, href: "/feedback?sentiment=negative" }] : []),
    ...(flagged ? [{ icon: <AlertTriangle className="h-4 w-4 text-amber" />, text: `${flagged} review(s) flagged for attention`, href: "/inbox" }] : []),
    ...needVerify.map((l) => ({ icon: <BadgeCheck className="h-4 w-4 text-blue" />, text: `Confirm your ${l.platform.name} profile and review link`, href: `/listings/${l.id}` })),
    ...(m.followUps ? [{ icon: <CalendarClock className="h-4 w-4 text-cyan" />, text: `${m.followUps} customer(s) due for a follow-up`, href: "/follow-ups" }] : []),
  ].slice(0, 6);

  return (
    <>
      <Hero
        eyebrow="Authority Command Center"
        title={`Assalam o Alaikum, ${first}`}
        description="Your reputation, review pipeline and brand authority in one view."
        stats={[
          { label: "Avg rating", value: m.totalReviews ? m.avgRating.toFixed(1) : "-" },
          { label: "Reviews", value: String(m.totalReviews) },
          { label: "AI mention", value: m.aiRate == null ? "-" : `${Math.round(m.aiRate)}%` },
        ]}
        actions={
          <>
            <Link href="/campaigns/new" className="btn-white">
              <Megaphone className="h-4 w-4" /> New campaign
            </Link>
            <Link href="/requests?new=1" className="btn-glass">
              <Send className="h-4 w-4" /> Request a review
            </Link>
          </>
        }
      />
      {ctx.workspace.demoMode && demoCount ? (
        <div className="mb-5">
          <Notice tone="violet">
            <strong>Demo Mode is on.</strong> Numbers below include fictional sample records (marked <DemoBadge />). They are not MADVERT LABS results. Turn Demo Mode off in the top bar to see real data only, or clear demo data in <Link href="/settings" className="text-blue underline">Settings</Link>.
          </Notice>
        </div>
      ) : null}

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <StatCard accent label="Total reviews" value={m.totalReviews} hint={`${m.verifiedReviews} verified`} href="/reviews" icon={<Star className="h-4 w-4" />} />
        <StatCard label="New this month" value={m.thisMonth} trend={m.growth} hint="vs last month" href="/reviews" />
        <StatCard label="Average rating" value={m.avgRating} decimals={2} hint="out of 5" href="/reputation" />
        <StatCard label="Requests sent" value={m.sent} hint={`${m.pending} in progress`} href="/requests" icon={<Send className="h-4 w-4" />} />
        <StatCard label="Request conversion" value={m.conversion} decimals={1} suffix="%" hint="sent → verified review" href="/requests" />
        <StatCard label="Awaiting follow-up" value={m.followUps} href="/follow-ups" icon={<CalendarClock className="h-4 w-4" />} />
        <StatCard label="Published testimonials" value={m.testimonials} href="/testimonials" icon={<Quote className="h-4 w-4" />} />
        <StatCard label="Active campaigns" value={m.campaigns} href="/campaigns" icon={<Megaphone className="h-4 w-4" />} />
        <StatCard label="Listings active" value={m.activeListings} hint={`${m.pendingListings} pending · ${m.totalListings} tracked`} href="/listings" icon={<ListChecks className="h-4 w-4" />} />
        <StatCard label="Brand mentions" value={m.mentions} href="/mentions" />
        <StatCard label="Verified backlinks" value={m.backlinks} href="/backlinks" icon={<Link2 className="h-4 w-4" />} />
        <StatCard label="AI mention rate" value={m.aiRate} decimals={1} suffix="%" hint={`${m.aiMeasurements} measurements`} href="/ai" icon={<Sparkles className="h-4 w-4" />} />
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-3">
        <Section title="Review growth" description="Reviews per month and average rating, last 12 months" className="xl:col-span-2">
          <TrendChart data={m.byMonth} x="month" y="reviews" y2="rating" />
        </Section>
        <Section title="Customer sentiment" description="Across all recorded reviews">
          <DonutChart data={m.sentiment} />
        </Section>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        <Section title="Review request funnel" description="Personal review links, from sent to verified">
          <Funnel data={m.funnel} />
          <p className="mt-3 text-[0.72rem] text-faint">Opening an external review page is not proof a review was posted. Only verified reviews count as completed.</p>
        </Section>
        <Section title="Reviews by platform">
          {m.byPlatform.length ? <BarsChart data={m.byPlatform.map((p) => ({ ...p, platform: PLATFORM_LABEL[p.platform] ?? p.platform }))} x="platform" y="count" horizontal height={230} label="Reviews" /> : <p className="text-[0.85rem] text-muted">No reviews recorded yet.</p>}
        </Section>
        <Section title="Ratings distribution">
          <BarsChart data={m.ratings} x="stars" y="count" color="#F5B942" height={230} label="Reviews" />
        </Section>
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-3">
        <Section title="Priority opportunities" description="What will move your reputation most this week">
          {opportunities.length ? (
            <ul className="space-y-2">
              {opportunities.map((o, i) => (
                <li key={i}>
                  <Link href={o.href} className="flex items-center gap-3 rounded-xl border border-line bg-elev/50 px-3 py-2.5 text-[0.85rem] transition hover:border-blue/40">
                    {o.icon}
                    <span className="flex-1">{o.text}</span>
                    <ArrowRight className="h-4 w-4 text-faint" />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[0.85rem] text-muted">Nothing urgent. Good time to start a review campaign.</p>
          )}
          <Link href="/assistant" className="mt-3 inline-flex items-center gap-1.5 text-[0.8rem] text-blue hover:underline">
            <Sparkles className="h-3.5 w-3.5" /> Ask Authority Intelligence for a weekly plan
          </Link>
        </Section>

        <Section title="Recent reviews" actions={<Link href="/reviews" className="text-[0.78rem] text-blue">All reviews</Link>}>
          <ul className="divide-y divide-line">
            {recent.map((r) => (
              <li key={r.id} className="py-2.5">
                <Link href={`/reviews/${r.id}`} className="block">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-[0.85rem] font-semibold">{r.reviewerName}</span>
                    <Stars value={r.rating ? Number(r.rating) : null} size={12} />
                  </div>
                  <p className="line-clamp-1 text-[0.8rem] text-muted">{r.content}</p>
                  <div className="mt-1 flex gap-1.5">
                    <Badge tone="blue">{PLATFORM_LABEL[r.platform] ?? r.platform}</Badge>
                    <StatusBadge value={r.verification} />
                    {r.isDemo ? <DemoBadge /> : null}
                  </div>
                </Link>
              </li>
            ))}
            {!recent.length ? <li className="py-6 text-center text-[0.85rem] text-muted">No reviews yet.</li> : null}
          </ul>
        </Section>

        <Section title="Recent activity" actions={<Link href="/activity" className="text-[0.78rem] text-blue">Activity feed</Link>}>
          <ul className="space-y-2.5">
            {activity.map((a) => (
              <li key={a.id} className="flex gap-3 text-[0.82rem]">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-cyan" />
                <span className="flex-1">
                  {a.summary}
                  <span className="block text-[0.72rem] text-faint">
                    {a.actor} · {a.createdAt.toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                  </span>
                </span>
              </li>
            ))}
            {!activity.length ? <li className="text-[0.85rem] text-muted">No activity yet.</li> : null}
          </ul>
        </Section>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-4">
        <Section title="Pending follow-ups" actions={<Link href="/follow-ups" className="text-[0.78rem] text-blue">Queue</Link>}>
          <ul className="space-y-2 text-[0.82rem]">
            {followUps.map((c) => (
              <li key={c.id} className="flex justify-between gap-2">
                <Link href={`/contacts/${c.id}`} className="truncate hover:text-blue">
                  {c.firstName} {c.lastName}
                </Link>
                <span className="shrink-0 text-faint">{c.nextFollowUpAt?.toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</span>
              </li>
            ))}
            {!followUps.length ? <li className="text-muted">None scheduled.</li> : null}
          </ul>
        </Section>
        <Section title="Upcoming tasks" actions={<Link href="/tasks" className="text-[0.78rem] text-blue">Tasks</Link>}>
          <ul className="space-y-2 text-[0.82rem]">
            {tasks.map((t) => (
              <li key={t.id} className="flex justify-between gap-2">
                <span className="truncate">{t.title}</span>
                {t.priority === "high" ? <Badge tone="red">High</Badge> : <span className="shrink-0 text-faint">{t.dueAt?.toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</span>}
              </li>
            ))}
            {!tasks.length ? <li className="text-muted">No open tasks.</li> : null}
          </ul>
        </Section>
        <Section title="Business listings" actions={<Link href="/listings" className="text-[0.78rem] text-blue">Manage</Link>}>
          <p className="num text-[2rem] font-extrabold">{m.listingCompletion}%</p>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-elev">
            <div className="h-full bg-grad" style={{ width: `${m.listingCompletion}%` }} />
          </div>
          <p className="mt-2 text-[0.78rem] text-muted">
            {m.activeListings} active · {m.verificationRequired} need verification
          </p>
        </Section>
        <Section title="Integration health" actions={<Link href="/integrations" className="text-[0.78rem] text-blue">Integrations</Link>}>
          <p className="num text-[2rem] font-extrabold">
            {connected}
            <span className="text-[1rem] text-faint">/{INTEGRATIONS.length}</span>
          </p>
          <p className="mt-1 text-[0.78rem] text-muted">connected. Messages run in {ctx.workspace.testMode ? "test mode (nothing leaves the system)" : "live mode"}.</p>
          {integrations
            .filter((i) => i.status === "error")
            .map((i) => (
              <p key={i.id} className="mt-1 text-[0.78rem] text-red">
                {i.provider}: {i.lastError}
              </p>
            ))}
        </Section>
      </div>
    </>
  );
}
