import Link from "next/link";
import { Badge, Empty, PageHeader, Section } from "@/components/ui";
import { getCtx } from "@/lib/server/auth";
import { aiMetrics } from "@/lib/server/ai-metrics";

export const metadata = { title: "Keyword Opportunities" };

export default async function Keywords() {
  const ctx = await getCtx();
  const m = await aiMetrics(ctx);
  const byCat = new Map<string, number>();
  for (const p of m.unmeasured) byCat.set(p.category ?? "Other", (byCat.get(p.category ?? "Other") ?? 0) + 1);
  return (
    <>
      <PageHeader eyebrow="AI SEO Intelligence" title="Keyword Opportunities" description="Buyer questions where MADVERT LABS is absent, and questions not yet measured. Search volume needs Search Console, Semrush or Ahrefs; none is estimated here." />
      <div className="grid gap-5 xl:grid-cols-2">
        <Section title={`Not mentioned (${m.missing.length})`} description="Measured at least once, never mentioned. Create a focused page, case study or FAQ answering each.">
          {m.missing.length ? (
            <ul className="divide-y divide-line text-[0.86rem]">
              {m.missing.map((p) => <li key={p.id} className="py-2"><Link href={`/ai/prompts/${p.id}`} className="hover:text-blue">{p.prompt}</Link><div className="mt-1 flex flex-wrap gap-1"><Badge>{p.category ?? "Prompt"}</Badge>{p.competitors.map((c) => <Badge key={c} tone="amber">{c}</Badge>)}</div></li>)}
            </ul>
          ) : <Empty title="Nothing missing yet" description="Record measurements first." />}
        </Section>
        <Section title={`Not yet measured (${m.unmeasured.length})`} description={[...byCat].map(([c, n]) => `${c}: ${n}`).join(" · ")}>
          <ul className="max-h-[560px] divide-y divide-line overflow-y-auto text-[0.86rem]">
            {m.unmeasured.sort((a, b) => a.priority - b.priority).map((p) => <li key={p.id} className="flex items-center justify-between gap-2 py-2"><Link href={`/ai/prompts/${p.id}`} className="hover:text-blue">{p.prompt}</Link><Badge tone={p.priority <= 2 ? "blue" : "gray"}>P{p.priority}</Badge></li>)}
          </ul>
        </Section>
      </div>
    </>
  );
}
