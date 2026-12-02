import { notFound } from "next/navigation";
import { AutomationEditor } from "@/components/automations/AutomationEditor";
import { PageHeader } from "@/components/ui";
import { getCtx } from "@/lib/server/auth";
import { db } from "@/lib/server/db";

export default async function AutomationPage({ params }: { params: Promise<{ id: string }> }) {
  const ctx = await getCtx();
  const { id } = await params;
  const a = await db.automation.findFirst({ where: { id, workspaceId: ctx.workspace.id }, include: { steps: { orderBy: { position: "asc" } }, runs: { orderBy: { createdAt: "desc" }, take: 40 } } });
  if (!a) notFound();
  const [templates, contacts] = await Promise.all([
    db.communicationTemplate.findMany({ where: { workspaceId: ctx.workspace.id, ...ctx.demo }, select: { id: true, name: true, channel: true } }),
    db.contact.findMany({ where: { id: { in: a.runs.map((r) => r.contactId).filter(Boolean) as string[] } }, select: { id: true, firstName: true, lastName: true } }),
  ]);
  const name = new Map(contacts.map((c) => [c.id, `${c.firstName} ${c.lastName ?? ""}`.trim()]));
  return (
    <>
      <PageHeader eyebrow="Automation Builder" title={a.name} />
      <AutomationEditor
        id={a.id}
        templates={templates}
        initial={{ name: a.name, trigger: a.trigger as "contact_created", triggerConfig: (a.triggerConfig as Record<string, unknown>) ?? {}, active: a.active, steps: a.steps.map((s) => ({ type: s.type as "wait", config: (s.config as Record<string, unknown>) ?? {} })) }}
        runs={a.runs.map((r) => ({ id: r.id, status: r.status, isTest: r.isTest, contact: name.get(r.contactId ?? "") ?? "-", createdAt: r.createdAt.toISOString(), resumeAt: r.resumeAt?.toISOString() ?? null, error: r.error, log: (r.log as { at: string; step: number; type: string; result: string }[]) ?? [] }))}
      />
    </>
  );
}
