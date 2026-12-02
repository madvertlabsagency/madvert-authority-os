import Link from "next/link";
import { Bot, Globe2, ListChecks, Target } from "lucide-react";
import { BarsChart, DonutChart, TrendChart } from "@/components/charts";
import { StatCard } from "@/components/StatCard";
import { Badge, Empty, Notice, PageHeader, Section } from "@/components/ui";
import { getCtx } from "@/lib/server/auth";
import { aiMetrics } from "@/lib/server/ai-metrics";

export const metadata = { title: "AI Visibility" };

export default async function AiPage() {
  const ctx = await getCtx();
  const m = await aiMetrics(ctx);
  return (
    <>
      <PageHeader eyebrow="AI SEO Intelligence" title="AI Visibility" description="How often AI assistants mention MADVERT LABS for the questions buyers ask. Every figure comes from measurements recorded in the Prompt Tracker." actions={<Link href="/ai/prompts" className="btn-primary">Prompt Tracker</Link>} />
      <Notice tone="violet">AI answers change by user, location and time. Manual checks reflect what one person saw in the consumer app on one day. API checks show what a model returned through its API, which is not the same as consumer search results. Neither is a ranking.</Notice>
      <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Mention rate" value={m.rate} decimals={1} suffix="%" accent icon={<Bot className="h-4 w-4" />} hint={`${m.measurements} measurement(s)`} />
        <StatCard label="Prompts tracked" value={m.prompts} icon={<ListChecks className="h-4 w-4" />} hint={`${m.measured} measured`} href="/ai/prompts" />
        <StatCard label="Missing opportunities" value={m.missing.length} icon={<Target className="h-4 w-4" />} hint="Measured, never mentioned" href="/keywords" />
        <StatCard label="Cited domains" value={m.topDomains.length} icon={<Globe2 className="h-4 w-4" />} hint={`${m.apiShare}% of checks via API`} href="/ai/citations" />
      </div>
      {!m.measurements ? (
        <div className="mt-5"><Empty title="No AI measurements yet" description="Open a prompt, ask it in ChatGPT, Gemini, Perplexity or Google, and record whether MADVERT LABS was mentioned." action={<Link href="/ai/prompts" className="btn-primary">Start measuring</Link>} /></div>
      ) : (
        <div className="mt-5 grid gap-5 xl:grid-cols-2">
          <Section title="Mention rate over time"><TrendChart data={m.months} x="month" y="rate" label="Mention rate %" /></Section>
          <Section title="Mention rate by AI platform"><BarsChart data={m.byPlatform} x="platform" y="rate" label="Mention rate %" /></Section>
          <Section title="Share of mentions" description="MADVERT LABS vs competitors named in the same answers."><DonutChart data={m.share} /></Section>
          <Section title="Most cited sources" actions={<Link href="/ai/citations" className="text-[0.8rem] text-blue">All</Link>}>
            <ul className="divide-y divide-line text-[0.86rem]">
              {m.topDomains.slice(0, 8).map((d) => <li key={d.domain} className="flex items-center justify-between py-2"><span>{d.domain} {d.owned ? <Badge tone="green">Yours</Badge> : null}</span><span className="num text-muted">{d.count}</span></li>)}
              {!m.topDomains.length ? <li className="py-2 text-muted">No citations recorded.</li> : null}
            </ul>
          </Section>
        </div>
      )}
      <Section title="Missing opportunities" className="mt-5" description="Prompts that were measured but MADVERT LABS was not mentioned.">
        <ul className="divide-y divide-line text-[0.86rem]">
          {m.missing.slice(0, 10).map((p) => <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-2"><Link href={`/ai/prompts/${p.id}`} className="hover:text-blue">{p.prompt}</Link><span className="text-[0.76rem] text-muted">{p.competitors.length ? `Named instead: ${p.competitors.join(", ")}` : "No brand named"}</span></li>)}
          {!m.missing.length ? <li className="py-2 text-muted">None recorded.</li> : null}
        </ul>
      </Section>
    </>
  );
}
