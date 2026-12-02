import { AI_PLATFORMS } from "../defaults";
import type { Ctx } from "./auth";
import { db } from "./db";
import { lastMonths, monthLabel } from "./metrics";

/** Aggregates recorded AI measurements. Every number comes from measurements a person or an API check recorded. */
export async function aiMetrics(ctx: Ctx) {
  const W = { workspaceId: ctx.workspace.id, ...ctx.demo };
  const [prompts, ms] = await Promise.all([
    db.aiPrompt.findMany({ where: { ...W, active: true }, select: { id: true, prompt: true, category: true, priority: true } }),
    db.aiMeasurement.findMany({ where: W, select: { id: true, promptId: true, platform: true, method: true, brandMentioned: true, competitorsMentioned: true, measuredAt: true, citations: { select: { domain: true, url: true, isOwned: true } } }, orderBy: { measuredAt: "desc" } }),
  ]);
  const rate = (xs: { brandMentioned: boolean }[]) => (xs.length ? Math.round((xs.filter((m) => m.brandMentioned).length / xs.length) * 1000) / 10 : null);
  const byPlatform = AI_PLATFORMS.map((p) => {
    const xs = ms.filter((m) => m.platform === p.key);
    return { key: p.key, platform: p.label, measurements: xs.length, rate: rate(xs) ?? 0, hasData: xs.length > 0 };
  }).filter((p) => p.hasData);
  const months = lastMonths(6).map((k) => {
    const xs = ms.filter((m) => m.measuredAt.toISOString().slice(0, 7) === k);
    return { month: monthLabel(k), rate: rate(xs) ?? 0, n: xs.length };
  });
  const shares: Record<string, number> = { "MADVERT LABS": ms.filter((m) => m.brandMentioned).length };
  for (const m of ms) for (const c of m.competitorsMentioned) shares[c] = (shares[c] ?? 0) + 1;
  const share = Object.entries(shares).map(([name, value]) => ({ name, value })).filter((x) => x.value > 0).sort((a, b) => b.value - a.value).slice(0, 8);
  const domains: Record<string, { n: number; owned: boolean }> = {};
  for (const m of ms) for (const c of m.citations) domains[c.domain] = { n: (domains[c.domain]?.n ?? 0) + 1, owned: c.isOwned };
  const topDomains = Object.entries(domains).map(([domain, v]) => ({ domain, count: v.n, owned: v.owned })).sort((a, b) => b.count - a.count);
  const measuredIds = new Set(ms.map((m) => m.promptId));
  const mentionedIds = new Set(ms.filter((m) => m.brandMentioned).map((m) => m.promptId));
  const latest = new Map<string, (typeof ms)[number]>();
  for (const m of ms) if (!latest.has(m.promptId)) latest.set(m.promptId, m);
  const missing = prompts.filter((p) => measuredIds.has(p.id) && !mentionedIds.has(p.id)).map((p) => ({ ...p, competitors: latest.get(p.id)?.competitorsMentioned ?? [] }));
  return {
    prompts: prompts.length,
    measured: measuredIds.size,
    unmeasured: prompts.filter((p) => !measuredIds.has(p.id)),
    measurements: ms.length,
    apiShare: ms.length ? Math.round((ms.filter((m) => m.method === "api_model").length / ms.length) * 100) : 0,
    rate: rate(ms),
    byPlatform,
    months,
    share,
    topDomains,
    missing,
  };
}
