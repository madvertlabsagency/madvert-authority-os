import Link from "next/link";
import { Chat } from "@/components/assistant/Chat";
import { TaskButton } from "@/components/intel/TaskButton";
import { Badge, Notice, PageHeader, Section } from "@/components/ui";
import { getCtx } from "@/lib/server/auth";
import { weeklyPlan, workspaceFacts } from "@/lib/server/assistant";
import { db } from "@/lib/server/db";

export const metadata = { title: "Authority Intelligence" };

export default async function AssistantPage() {
  const ctx = await getCtx();
  const f = await workspaceFacts(ctx);
  const plan = weeklyPlan(f);
  const prov = await db.integrationConfig.findFirst({ where: { workspaceId: ctx.workspace.id, status: "connected", provider: { in: ["openai", "gemini"] } } });
  return (
    <>
      <PageHeader eyebrow="Overview" title="Authority Intelligence" description="Your weekly plan and answers built from this workspace's own data. It never writes or suggests fake reviews." />
      {f.demo ? <Notice tone="amber">Demo Mode is on. The plan below includes sample data.</Notice> : null}
      <div className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <Section title="This week's plan">
          <ol className="space-y-3">
            {plan.map((p, i) => (
              <li key={p.title} className="flex gap-3">
                <span className="num grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-grad text-[0.75rem] font-bold text-white">{String(i + 1).padStart(2, "0")}</span>
                <div className="min-w-0 flex-1"><Link href={p.href} className="font-semibold hover:text-blue">{p.title}</Link> {p.priority === "high" ? <Badge tone="red">High</Badge> : null}<p className="text-[0.82rem] text-muted">{p.why}</p></div>
                <TaskButton title={p.title} priority={p.priority} />
              </li>
            ))}
          </ol>
        </Section>
        <Chat provider={prov?.provider ?? null} />
      </div>
    </>
  );
}
