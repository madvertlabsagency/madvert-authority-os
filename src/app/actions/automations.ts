"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { executeRun } from "@/lib/server/automation";
import { requirePermission } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { activity } from "@/lib/server/log";

type R = { ok?: boolean; error?: string; id?: string };
const err = (e: unknown): R => ({ error: e instanceof z.ZodError ? (e.issues[0]?.message ?? "Invalid") : e instanceof Error ? e.message : "Something went wrong." });
const TRIGGERS = ["contact_created", "project_completed", "contact_tagged", "request_sent", "link_clicked", "feedback_submitted", "review_verified", "testimonial_submitted", "follow_up_due", "opted_out"] as const;
const STEPS = ["send_email", "send_whatsapp", "send_sms", "wait", "condition", "update_status", "add_tag", "create_task", "assign", "notify", "update_campaign", "stop"] as const;

const schema = z.object({
  name: z.string().trim().min(2).max(120),
  trigger: z.enum(TRIGGERS),
  triggerConfig: z.record(z.string(), z.unknown()).default({}),
  active: z.boolean(),
  steps: z.array(z.object({ type: z.enum(STEPS), config: z.record(z.string(), z.unknown()) })).max(30),
});
export type AutomationInput = z.input<typeof schema>;

export async function saveAutomation(id: string | null, input: AutomationInput): Promise<R> {
  try {
    const ctx = await requirePermission("campaigns.approve");
    const d = schema.parse(input);
    if (d.active && !d.steps.some((s) => s.type === "condition" && s.config.check === "consent") && d.steps.some((s) => s.type.startsWith("send_"))) return { error: "Add a 'communication consent' condition before any send step." };
    let autoId = id;
    if (id) {
      const a = await db.automation.findFirst({ where: { id, workspaceId: ctx.workspace.id } });
      if (!a) return { error: "Automation not found." };
      await db.$transaction([db.automation.update({ where: { id }, data: { name: d.name, trigger: d.trigger, triggerConfig: d.triggerConfig as object, active: d.active } }), db.automationStep.deleteMany({ where: { automationId: id } }), db.automationStep.createMany({ data: d.steps.map((s, i) => ({ automationId: id, position: i, type: s.type, config: s.config as object })) })]);
    } else {
      const a = await db.automation.create({ data: { workspaceId: ctx.workspace.id, name: d.name, trigger: d.trigger, triggerConfig: d.triggerConfig as object, active: d.active, steps: { create: d.steps.map((s, i) => ({ position: i, type: s.type, config: s.config as object })) } } });
      autoId = a.id;
    }
    await activity(ctx.workspace.id, ctx.user.name, "saved", "automation", autoId, `Saved automation ${d.name}${d.active ? " (active)" : ""}`);
    revalidatePath("/automations");
    return { ok: true, id: autoId! };
  } catch (e) {
    return err(e);
  }
}

export async function testRun(id: string, contactId: string): Promise<R> {
  try {
    const ctx = await requirePermission("records.write");
    const a = await db.automation.findFirst({ where: { id, workspaceId: ctx.workspace.id } });
    const c = await db.contact.findFirst({ where: { id: contactId, workspaceId: ctx.workspace.id } });
    if (!a || !c) return { error: "Choose a contact." };
    const run = await db.automationRun.create({ data: { automationId: id, workspaceId: ctx.workspace.id, contactId, isTest: true } });
    await executeRun(run.id);
    revalidatePath(`/automations/${id}`);
    return { ok: true, id: run.id };
  } catch (e) {
    return err(e);
  }
}

export async function retryRun(runId: string): Promise<R> {
  try {
    const ctx = await requirePermission("campaigns.approve");
    const r = await db.automationRun.findFirst({ where: { id: runId, workspaceId: ctx.workspace.id } });
    if (!r) return { error: "Run not found." };
    await db.automationRun.update({ where: { id: runId }, data: { status: "running", error: null } });
    await executeRun(runId);
    revalidatePath(`/automations/${r.automationId}`);
    return { ok: true };
  } catch (e) {
    return err(e);
  }
}

export async function deleteAutomation(id: string): Promise<R> {
  const ctx = await requirePermission("campaigns.approve");
  await db.automation.deleteMany({ where: { id, workspaceId: ctx.workspace.id } });
  revalidatePath("/automations");
  return { ok: true };
}
