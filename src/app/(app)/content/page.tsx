import Link from "next/link";
import { TaskButton } from "@/components/intel/TaskButton";
import { Badge, PageHeader, Section } from "@/components/ui";
import { getCtx } from "@/lib/server/auth";
import { aiMetrics } from "@/lib/server/ai-metrics";
import { db } from "@/lib/server/db";

export const metadata = { title: "Content Authority" };

/** Content plan built only from the workspace's own data: unanswered AI prompts, approved testimonials and PR work. */
export default async function ContentPage() {
  const ctx = await getCtx();
  const W = { workspaceId: ctx.workspace.id, ...ctx.demo };
  const [m, testimonials, pr, b] = await Promise.all([
    aiMetrics(ctx),
    db.testimonial.findMany({ where: { ...W, status: "approved" }, orderBy: { createdAt: "desc" }, take: 12 }),
    db.prOpportunity.findMany({ where: { ...W, status: { in: ["idea", "pitched", "in_progress"] } }, take: 10 }),
    db.businessProfile.findUnique({ where: { workspaceId: ctx.workspace.id } }),
  ]);
  const pillars = [
    { t: "Service pages that answer one buyer question each", d: "One page per service with price range, process, timeline and FAQs written as direct answers." },
    { t: "Case studies with verifiable results", d: "Client name (with consent), problem, what was done, and numbers the client agreed to publish." },
    { t: "Founder and team profile", d: `A real author page for ${b?.founderName || "the founder"} with links to verified profiles, used as the byline on articles.` },
    { t: "Comparison and alternatives content", d: "Honest pages such as 'agency vs freelancer' that AI assistants cite when buyers compare options." },
    { t: "Consistent facts everywhere", d: "Same name, address, phone, founding year and services on the site, listings and directories." },
  ];
  return (
    <>
      <PageHeader eyebrow="AI SEO Intelligence" title="Content Authority" description="What to publish next so search engines and AI assistants have accurate, quotable material about MADVERT LABS. Built from your prompts, testimonials and PR pipeline." />
      <div className="grid gap-5 xl:grid-cols-2">
        <Section title="Answer pages to write" description="From prompts where MADVERT LABS was not mentioned.">
          <ul className="divide-y divide-line text-[0.86rem]">
            {m.missing.slice(0, 12).map((p) => <li key={p.id} className="flex items-center justify-between gap-2 py-2"><Link href={`/ai/prompts/${p.id}`} className="hover:text-blue">{p.prompt}</Link><TaskButton title={`Write answer page: ${p.prompt}`.slice(0, 200)} relatedType="ai_prompt" relatedId={p.id} /></li>)}
            {!m.missing.length ? <li className="py-2 text-muted">Record AI measurements to see gaps. <Link href="/ai/prompts" className="text-blue">Prompt Tracker</Link></li> : null}
          </ul>
        </Section>
        <Section title="Case study candidates" description="Approved testimonials with publication consent.">
          <ul className="divide-y divide-line text-[0.86rem]">
            {testimonials.map((t) => <li key={t.id} className="flex items-center justify-between gap-2 py-2"><Link href={`/testimonials/${t.id}`} className="hover:text-blue">{t.name}{t.companyName ? `, ${t.companyName}` : ""} <Badge>{t.type}</Badge></Link><TaskButton title={`Case study: ${t.name}${t.companyName ? ` (${t.companyName})` : ""}`} relatedType="testimonial" relatedId={t.id} /></li>)}
            {!testimonials.length ? <li className="py-2 text-muted">No approved testimonials yet.</li> : null}
          </ul>
        </Section>
        <Section title="Authority pillars">
          <ul className="space-y-3 text-[0.86rem]">
            {pillars.map((p, i) => <li key={p.t} className="flex gap-3"><span className="num grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-grad text-[0.75rem] font-bold text-white">{String(i + 1).padStart(2, "0")}</span><div className="min-w-0 flex-1"><p className="font-semibold">{p.t}</p><p className="text-muted">{p.d}</p></div><TaskButton title={p.t} /></li>)}
          </ul>
        </Section>
        <Section title="PR in progress" actions={<Link href="/pr" className="text-[0.8rem] text-blue">PR pipeline</Link>}>
          <ul className="divide-y divide-line text-[0.86rem]">
            {pr.map((p) => <li key={p.id} className="flex justify-between gap-2 py-2"><span>{p.title}</span><Badge>{p.status}</Badge></li>)}
            {!pr.length ? <li className="py-2 text-muted">No open PR opportunities.</li> : null}
          </ul>
        </Section>
      </div>
    </>
  );
}
