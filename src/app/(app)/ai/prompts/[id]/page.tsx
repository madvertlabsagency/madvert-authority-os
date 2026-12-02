import Link from "next/link";
import { notFound } from "next/navigation";
import { MeasurementForm } from "@/components/ai/MeasurementForm";
import { Badge, DemoBadge, LinkOut, PageHeader, Section } from "@/components/ui";
import { AI_PLATFORMS } from "@/lib/defaults";
import { can } from "@/lib/roles";
import { getCtx } from "@/lib/server/auth";
import { db } from "@/lib/server/db";

export default async function PromptPage({ params }: { params: Promise<{ id: string }> }) {
  const ctx = await getCtx();
  const { id } = await params;
  const p = await db.aiPrompt.findFirst({ where: { id, workspaceId: ctx.workspace.id }, include: { measurements: { where: ctx.demo, include: { citations: true }, orderBy: { measuredAt: "desc" } } } });
  if (!p) notFound();
  const apis = (await db.integrationConfig.findMany({ where: { workspaceId: ctx.workspace.id, status: "connected", provider: { in: ["openai", "perplexity", "gemini"] } } })).map((i) => i.provider as "openai");
  const label = (k: string) => AI_PLATFORMS.find((x) => x.key === k)?.label ?? k;
  const rate = p.measurements.length ? Math.round((p.measurements.filter((m) => m.brandMentioned).length / p.measurements.length) * 100) : null;
  return (
    <>
      <PageHeader eyebrow="AI Prompt" title={p.prompt} description={<span className="flex gap-2"><Badge>{p.category ?? "Prompt"}</Badge><Badge>{p.market ?? "-"}</Badge><Badge tone="blue">{rate == null ? "Not measured" : `Mentioned in ${rate}% of measurements`}</Badge></span>} actions={<Link href="/ai/prompts" className="btn-secondary">All prompts</Link>} />
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_460px]">
        <Section title={`Measurements (${p.measurements.length})`}>
          <ul className="space-y-3">
            {p.measurements.map((m) => (
              <li key={m.id} className="rounded-xl border border-line p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold">{label(m.platform)}</span>
                  <Badge tone={m.method === "api_model" ? "violet" : "gray"}>{m.method === "api_model" ? "API model, not consumer UI" : m.method === "import" ? "Imported" : "Manual consumer check"}</Badge>
                  <Badge tone={m.brandMentioned ? "green" : "red"}>{m.brandMentioned ? `Mentioned${m.mentionPosition ? ` #${m.mentionPosition}` : ""}` : "Not mentioned"}</Badge>
                  {m.isDemo ? <DemoBadge /> : null}
                  <span className="ml-auto text-[0.75rem] text-faint">{m.measuredAt.toLocaleString("en-GB")} {m.location ? `· ${m.location}` : ""}</span>
                </div>
                {m.competitorsMentioned.length ? <p className="mt-2 text-[0.8rem] text-muted">Competitors: {m.competitorsMentioned.join(", ")}</p> : null}
                {m.response ? <details className="mt-2"><summary className="cursor-pointer text-[0.8rem] text-blue">Response</summary><p className="mt-2 text-[0.82rem] whitespace-pre-line text-muted">{m.response}</p></details> : null}
                {m.citations.length ? <ul className="mt-2 flex flex-wrap gap-2 text-[0.78rem]">{m.citations.map((c) => <li key={c.id}><LinkOut href={c.url}>{c.domain}</LinkOut>{c.isOwned ? " (yours)" : ""}</li>)}</ul> : null}
              </li>
            ))}
            {!p.measurements.length ? <li className="text-muted">No measurements yet. Ask the question in each AI assistant and record what it says.</li> : null}
          </ul>
        </Section>
        {can(ctx.role, "intel.write") ? <MeasurementForm promptId={p.id} apis={apis} /> : null}
      </div>
    </>
  );
}
