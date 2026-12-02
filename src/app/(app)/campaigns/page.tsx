import Link from "next/link";
import { Plus } from "lucide-react";
import { DemoBadge, Empty, PageHeader, StatusBadge } from "@/components/ui";
import { platformLabel } from "@/lib/platforms";
import { getCtx } from "@/lib/server/auth";
import { db } from "@/lib/server/db";

export const metadata = { title: "Review Campaigns" };

export default async function CampaignsPage() {
  const ctx = await getCtx();
  const list = await db.reviewCampaign.findMany({ where: { workspaceId: ctx.workspace.id, ...ctx.demo }, include: { _count: { select: { members: true } }, requests: { select: { stage: true, sentAt: true } } }, orderBy: { createdAt: "desc" } });
  return (
    <>
      <PageHeader eyebrow="Reputation" title="Review Campaigns" description="Personalised review requests to many customers, with polite reminders that stop when they are done." actions={<Link href="/campaigns/new" className="btn-primary"><Plus className="h-4 w-4" /> New campaign</Link>} />
      {!list.length ? (
        <Empty title="No campaigns yet" description="Start with customers whose project finished in the last few weeks." action={<Link href="/campaigns/new" className="btn-primary">New campaign</Link>} />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {list.map((c) => {
            const sent = c.requests.filter((r) => r.sentAt).length;
            const verified = c.requests.filter((r) => ["verified", "completed"].includes(r.stage)).length;
            const feedback = c.requests.filter((r) => ["feedback", "platform_opened", "awaiting_verification", "verified", "testimonial", "completed"].includes(r.stage)).length;
            return (
              <Link key={c.id} href={`/campaigns/${c.id}`} className="card block p-5 transition hover:-translate-y-0.5 hover:border-blue/40">
                <div className="flex items-start justify-between gap-2">
                  <h2 className="h-display text-[1.02rem]">{c.name}</h2>
                  <span className="flex gap-1.5"><StatusBadge value={c.status} />{c.isDemo ? <DemoBadge /> : null}</span>
                </div>
                <p className="mt-1 text-[0.78rem] text-muted">{c.channel} · {c._count.members} customers · {c.destinations.map(platformLabel).join(", ")}</p>
                <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                  {[["Sent", sent], ["Feedback", feedback], ["Verified", verified]].map(([k, v]) => (
                    <div key={k} className="rounded-lg bg-elev/60 py-2"><p className="num text-[1.2rem] font-extrabold">{v}</p><p className="text-[0.68rem] text-muted uppercase">{k}</p></div>
                  ))}
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </>
  );
}
