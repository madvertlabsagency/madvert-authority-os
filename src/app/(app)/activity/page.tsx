import { DemoBadge, PageHeader } from "@/components/ui";
import { getCtx } from "@/lib/server/auth";
import { db } from "@/lib/server/db";

export const metadata = { title: "Activity Feed" };

export default async function ActivityPage() {
  const ctx = await getCtx();
  const items = await db.activityLog.findMany({ where: { workspaceId: ctx.workspace.id, ...ctx.demo }, orderBy: { createdAt: "desc" }, take: 200 });
  return (
    <>
      <PageHeader eyebrow="Overview" title="Activity Feed" description="What changed, who did it and when." />
      <ol className="card divide-y divide-line">
        {items.map((a) => (
          <li key={a.id} className="flex flex-wrap items-center gap-3 px-5 py-3 text-[0.86rem]">
            <span className="h-2 w-2 rounded-full bg-cyan" />
            <span className="flex-1">{a.summary}</span>
            <span className="text-[0.75rem] text-faint">{a.actor} · {a.entityType.replace(/_/g, " ")} · {a.createdAt.toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</span>
            {a.isDemo ? <DemoBadge /> : null}
          </li>
        ))}
        {!items.length ? <li className="px-5 py-10 text-center text-muted">No activity yet.</li> : null}
      </ol>
    </>
  );
}
