import { Pipeline, type Card } from "@/components/requests/Pipeline";
import { Notice, PageHeader } from "@/components/ui";
import { can } from "@/lib/roles";
import { getCtx } from "@/lib/server/auth";
import { db } from "@/lib/server/db";

export const metadata = { title: "Review Requests" };

export default async function RequestsPage() {
  const ctx = await getCtx();
  const W = { workspaceId: ctx.workspace.id, ...ctx.demo };
  const [reqs, templates, pages] = await Promise.all([
    db.reviewRequest.findMany({ where: W, include: { contact: true, campaign: true }, orderBy: { updatedAt: "desc" }, take: 600 }),
    db.communicationTemplate.findMany({ where: { workspaceId: ctx.workspace.id, ...ctx.demo }, select: { id: true, name: true, channel: true } }),
    db.reviewPage.findMany({ where: { workspaceId: ctx.workspace.id, published: true }, select: { id: true, name: true } }),
  ]);
  const cards: Card[] = reqs.map((r) => ({ id: r.id, contactId: r.contactId, name: `${r.contact.firstName} ${r.contact.lastName ?? ""}`.trim(), channel: r.channel, stage: r.stage, sentAt: r.sentAt?.toISOString() ?? null, followUps: r.followUpCount, isDemo: r.isDemo, campaign: r.campaign?.name ?? null }));
  return (
    <>
      <PageHeader eyebrow="Reputation" title="Review Requests" description="Every personal review link and where it stands. Drag a card or use its menu to change the stage." />
      <div className="mb-4">
        <Notice tone="amber">Link opens, portal visits and platform clicks move cards forward automatically. A card reaches <strong>Review Verified</strong> only after the review is recorded and checked on the platform, or synced by an authorised integration.</Notice>
      </div>
      <Pipeline cards={cards} templates={templates} pages={pages} canWrite={can(ctx.role, "records.write")} />
    </>
  );
}
