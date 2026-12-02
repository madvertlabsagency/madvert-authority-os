"use server";

import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { activity } from "@/lib/server/log";
import { buildReport, REPORT_TYPES, type ReportType } from "@/lib/server/reports";

export async function generateReport(input: { type: string; from: string; to: string }): Promise<{ ok?: boolean; error?: string; id?: string }> {
  try {
    const ctx = await requirePermission("intel.write");
    const t = REPORT_TYPES.find((x) => x.key === input.type);
    if (!t) return { error: "Choose a report type." };
    const from = new Date(`${input.from}T00:00:00Z`);
    const to = new Date(`${input.to}T23:59:59Z`);
    if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime()) || from > to) return { error: "Choose a valid date range." };
    const data = await buildReport(ctx, t.key as ReportType, from, to);
    const r = await db.report.create({ data: { workspaceId: ctx.workspace.id, type: t.key, title: data.title, periodStart: from, periodEnd: to, data: data as object, createdBy: ctx.user.name, isDemo: ctx.workspace.demoMode } });
    await activity(ctx.workspace.id, ctx.user.name, "generated", "report", r.id, `Generated ${data.title} (${data.period})`);
    revalidatePath("/reports");
    return { ok: true, id: r.id };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Could not generate the report." };
  }
}

export async function deleteReport(id: string): Promise<{ ok?: boolean; error?: string }> {
  const ctx = await requirePermission("intel.write");
  await db.report.deleteMany({ where: { id, workspaceId: ctx.workspace.id } });
  revalidatePath("/reports");
  return { ok: true };
}
