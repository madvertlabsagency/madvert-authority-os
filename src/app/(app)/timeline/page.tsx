import Link from "next/link";
import { DemoBadge, PageHeader } from "@/components/ui";
import { platformLabel } from "@/lib/platforms";
import { getCtx } from "@/lib/server/auth";
import { db } from "@/lib/server/db";

export const metadata = { title: "Customer Timeline" };

export default async function TimelinePage() {
  const ctx = await getCtx();
  const events = await db.reviewEvent.findMany({ where: { workspaceId: ctx.workspace.id, ...ctx.demo }, include: { request: { include: { contact: true } } }, orderBy: { createdAt: "desc" }, take: 150 });
  return (
    <>
      <PageHeader eyebrow="Customer Management" title="Customer Timeline" description="Every customer interaction with review links and pages, newest first." />
      <ol className="card relative space-y-0 divide-y divide-line">
        {events.map((e) => {
          const c = e.request?.contact;
          const pl = (e.data as { platform?: string }).platform;
          return (
            <li key={e.id} className="flex items-center gap-4 px-5 py-3 text-[0.86rem]">
              <span className="w-36 shrink-0 text-[0.75rem] text-faint">{e.createdAt.toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</span>
              <span className="flex-1">{c ? <Link href={`/contacts/${c.id}`} className="font-semibold hover:text-blue">{c.firstName} {c.lastName}</Link> : "Anonymous visitor"} <span className="text-muted">{e.type.replace(/_/g, " ")}{pl ? ` · ${platformLabel(pl)}` : ""}</span></span>
              {e.isDemo ? <DemoBadge /> : null}
            </li>
          );
        })}
        {!events.length ? <li className="px-5 py-10 text-center text-muted">No events yet.</li> : null}
      </ol>
    </>
  );
}
