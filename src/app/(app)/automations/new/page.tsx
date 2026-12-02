import { AutomationEditor } from "@/components/automations/AutomationEditor";
import { PageHeader } from "@/components/ui";
import { DEFAULT_AUTOMATION } from "@/lib/defaults";
import { requirePermission } from "@/lib/server/auth";
import { db } from "@/lib/server/db";

export default async function NewAutomation() {
  const ctx = await requirePermission("campaigns.approve");
  const templates = await db.communicationTemplate.findMany({ where: { workspaceId: ctx.workspace.id, ...ctx.demo }, select: { id: true, name: true, channel: true } });
  return (
    <>
      <PageHeader eyebrow="Automation Builder" title="New automation" />
      <AutomationEditor id={null} templates={templates} runs={[]} initial={{ name: "New automation", trigger: "project_completed", triggerConfig: {}, active: false, steps: DEFAULT_AUTOMATION.steps.map((s) => ({ type: s.type as "wait", config: s.config })) }} />
    </>
  );
}
