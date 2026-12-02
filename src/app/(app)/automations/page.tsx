import Link from "next/link";
import { Plus } from "lucide-react";
import { DemoBadge, Notice, PageHeader, StatusBadge } from "@/components/ui";
import { getCtx } from "@/lib/server/auth";
import { db } from "@/lib/server/db";

export const metadata = { title: "Automation Builder" };

export default async function AutomationsPage() {
  const ctx = await getCtx();
  const list = await db.automation.findMany({ where: { workspaceId: ctx.workspace.id, ...ctx.demo }, include: { _count: { select: { steps: true, runs: true } } }, orderBy: { createdAt: "asc" } });
  return (
    <>
      <PageHeader eyebrow="Communication" title="Automation Builder" description="Trigger, conditions and actions. Every interval is editable, and workflows stop when the customer completes, declines or opts out." actions={<Link href="/automations/new" className="btn-primary"><Plus className="h-4 w-4" /> New automation</Link>} />
      <div className="mb-4"><Notice tone="blue">Waiting steps resume every 15 minutes (Vercel Cron). WhatsApp steps create a task with a click-to-chat link until the official WhatsApp Business Cloud API is connected.</Notice></div>
      <div className="grid gap-4 md:grid-cols-2">
        {list.map((a) => (
          <Link key={a.id} href={`/automations/${a.id}`} className="card block p-5 hover:border-blue/40">
            <div className="flex items-center justify-between gap-2"><h2 className="h-display text-[1rem]">{a.name}</h2><span className="flex gap-1.5"><StatusBadge value={a.active ? "active" : "paused"} label={a.active ? "Active" : "Off"} />{a.isDemo ? <DemoBadge /> : null}</span></div>
            <p className="mt-1 text-[0.8rem] text-muted">Trigger: {a.trigger.replace(/_/g, " ")} · {a._count.steps} steps · {a._count.runs} runs</p>
          </Link>
        ))}
      </div>
    </>
  );
}
