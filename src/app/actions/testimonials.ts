"use server";

import { revalidatePath } from "next/cache";
import { randomBytes } from "node:crypto";
import { z } from "zod";
import { requirePermission } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { activity } from "@/lib/server/log";

type R = { ok?: boolean; error?: string; id?: string };
const err = (e: unknown): R => ({ error: e instanceof z.ZodError ? (e.issues[0]?.message ?? "Invalid") : e instanceof Error ? e.message : "Something went wrong." });

export async function setTestimonial(id: string, data: { status?: "pending" | "approved" | "rejected"; featured?: boolean }): Promise<R> {
  try {
    const ctx = await requirePermission("records.write");
    const t = await db.testimonial.findFirst({ where: { id, workspaceId: ctx.workspace.id }, include: { consents: true } });
    if (!t) return { error: "Testimonial not found." };
    if (data.status === "approved" && !t.consents.some((c) => c.granted && c.scope !== "internal_only")) return { error: "The customer did not give permission to publish this. It can be approved for internal use only by leaving it pending." };
    await db.testimonial.update({ where: { id }, data });
    await activity(ctx.workspace.id, ctx.user.name, data.status ?? "updated", "testimonial", id, `${data.status ? `Testimonial ${data.status}` : "Testimonial updated"}: ${t.name}`);
    revalidatePath(`/testimonials/${id}`);
    return { ok: true };
  } catch (e) {
    return err(e);
  }
}

export async function saveWidget(id: string | null, input: { name: string; type: string; theme: string; platforms: string[]; minRating: number; maxItems: number }): Promise<R> {
  try {
    const ctx = await requirePermission("records.write");
    const d = z.object({ name: z.string().trim().min(2).max(80), type: z.enum(["carousel", "grid", "cards", "badge", "video_wall", "summary"]), theme: z.enum(["dark", "light"]), platforms: z.array(z.string().max(40)).max(20), minRating: z.number().int().min(1).max(5), maxItems: z.number().int().min(1).max(30) }).parse(input);
    if (id) {
      const w = await db.widget.findFirst({ where: { id, workspaceId: ctx.workspace.id } });
      if (!w) return { error: "Widget not found." };
      await db.widget.update({ where: { id }, data: d });
      revalidatePath("/widgets");
      return { ok: true, id };
    }
    const w = await db.widget.create({ data: { ...d, workspaceId: ctx.workspace.id, publicKey: randomBytes(9).toString("base64url") } });
    revalidatePath("/widgets");
    return { ok: true, id: w.id };
  } catch (e) {
    return err(e);
  }
}

export async function deleteWidget(id: string): Promise<R> {
  const ctx = await requirePermission("records.write");
  await db.widget.deleteMany({ where: { id, workspaceId: ctx.workspace.id } });
  revalidatePath("/widgets");
  return { ok: true };
}
