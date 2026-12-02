"use server";

import Papa from "papaparse";
import { dispatchWebhook } from "@/lib/server/webhooks";
import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/server/auth";
import { activity } from "@/lib/server/log";
import { createRecord, deleteRecords, getResource, updateRecord } from "@/lib/server/resource-engine";
import { fireTrigger } from "@/lib/server/automation";
import { db } from "@/lib/server/db";

type Result = { ok?: boolean; id?: string; error?: string; created?: number; failed?: { row: number; error: string }[] };
const msg = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong.");

export async function saveRecord(resource: string, id: string | null, input: Record<string, unknown>): Promise<Result> {
  try {
    const r = getResource(resource);
    const ctx = await requirePermission(r.perm);
    const before = id && r.model === "contact" ? await db.contact.findUnique({ where: { id } }) : null;
    const rec = id ? await updateRecord(r, ctx, id, input) : await createRecord(r, ctx, input);
    if (r.model === "contact") {
      const cid = String(rec.id);
      if (!id) await fireTrigger(ctx.workspace.id, "contact_created", cid).catch(() => {});
      if (rec.projectCompletedAt && !before?.projectCompletedAt) await fireTrigger(ctx.workspace.id, "project_completed", cid).catch(() => {});
      const newTags = ((rec.tags as string[]) ?? []).filter((t) => !(before?.tags ?? []).includes(t));
      for (const tag of newTags) await fireTrigger(ctx.workspace.id, "contact_tagged", cid, { tag }).catch(() => {});
      if (rec.optedOut && !before?.optedOut) await fireTrigger(ctx.workspace.id, "opted_out", cid).catch(() => {});
    }
    if (r.model === "review" && !id) await dispatchWebhook(ctx.workspace.id, "review.created", { reviewId: String(rec.id), platform: rec.platform, rating: rec.rating == null ? null : Number(rec.rating) }).catch(() => {});
    await activity(ctx.workspace.id, ctx.user.name, id ? "updated" : "created", r.singular, String(rec.id), `${id ? "Updated" : "Created"} ${r.singular}`);
    revalidatePath("/", "layout");
    return { ok: true, id: String(rec.id) };
  } catch (e) {
    return { error: msg(e) };
  }
}

export async function removeRecords(resource: string, ids: string[]): Promise<Result> {
  try {
    const r = getResource(resource);
    const ctx = await requirePermission(r.perm);
    const res = await deleteRecords(r, ctx, ids.slice(0, 500));
    await activity(ctx.workspace.id, ctx.user.name, "deleted", r.singular, null, `Deleted ${res.count} ${r.singular}(s)`);
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (e) {
    return { error: msg(e) };
  }
}

/** CSV import: header names may be field keys or labels. Rows that fail validation are reported, others are created. */
export async function importCsv(resource: string, csv: string): Promise<Result> {
  try {
    const r = getResource(resource);
    const ctx = await requirePermission(r.perm);
    const parsed = Papa.parse<Record<string, string>>(csv.slice(0, 5_000_000), { header: true, skipEmptyLines: true });
    const map = new Map<string, string>();
    for (const f of r.fields) {
      map.set(f.key.toLowerCase(), f.key);
      map.set(f.label.toLowerCase(), f.key);
    }
    let created = 0;
    const failed: { row: number; error: string }[] = [];
    for (const [i, raw] of parsed.data.slice(0, 5000).entries()) {
      const input: Record<string, unknown> = {};
      for (const [h, v] of Object.entries(raw)) {
        const k = map.get(h.trim().toLowerCase());
        if (k) input[k] = v;
      }
      try {
        await createRecord(r, ctx, input);
        created++;
      } catch (e) {
        failed.push({ row: i + 2, error: msg(e) });
      }
    }
    await activity(ctx.workspace.id, ctx.user.name, "imported", r.singular, null, `Imported ${created} ${r.singular}(s) from CSV`);
    revalidatePath("/", "layout");
    return { ok: true, created, failed: failed.slice(0, 50) };
  } catch (e) {
    return { error: msg(e) };
  }
}
