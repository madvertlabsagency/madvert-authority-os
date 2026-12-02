import { CampaignWizard } from "@/components/campaigns/CampaignWizard";
import { PageHeader } from "@/components/ui";
import { REVIEW_PLATFORMS } from "@/lib/defaults";
import { requirePermission } from "@/lib/server/auth";
import { db } from "@/lib/server/db";

export const metadata = { title: "New campaign" };

export default async function NewCampaign() {
  const ctx = await requirePermission("records.write");
  const [pages, templates, segments] = await Promise.all([
    db.reviewPage.findMany({ where: { workspaceId: ctx.workspace.id }, select: { id: true, name: true } }),
    db.communicationTemplate.findMany({ where: { workspaceId: ctx.workspace.id, ...ctx.demo, purpose: { in: ["request", "other"] } }, select: { id: true, name: true, channel: true, body: true } }),
    db.segment.findMany({ where: { workspaceId: ctx.workspace.id, ...ctx.demo }, select: { id: true, name: true } }),
  ]);
  return (
    <>
      <PageHeader eyebrow="Review Campaigns" title="New campaign" description="Five steps. Nothing is sent until a manager approves it." />
      <CampaignWizard pages={pages} templates={templates} segments={segments} destinations={REVIEW_PLATFORMS.filter((p) => p !== "other")} />
    </>
  );
}
