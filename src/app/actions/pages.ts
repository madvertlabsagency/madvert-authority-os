"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requirePermission } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { activity } from "@/lib/server/log";
import { PAGE_TEMPLATES as TEMPLATES } from "@/lib/defaults";

type R = { ok?: boolean; error?: string; id?: string };
const err = (e: unknown): R => ({ error: e instanceof z.ZodError ? (e.issues[0]?.message ?? "Invalid input") : e instanceof Error ? e.message : "Something went wrong." });

const pageSchema = z.object({
  name: z.string().trim().min(2).max(100),
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9-]{3,60}$/, "Slug: 3-60 lowercase letters, numbers or dashes"),
  template: z.enum(TEMPLATES),
  headline: z.string().trim().min(2).max(120),
  subtext: z.string().trim().max(400),
  logoUrl: z.union([z.literal(""), z.string().url()]),
  brandColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  accentColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  thankYou: z.string().trim().max(240),
  utmCampaign: z.string().max(80),
  askRating: z.boolean(),
  allowWritten: z.boolean(),
  allowVideo: z.boolean(),
  allowAudio: z.boolean(),
  showCopyTool: z.boolean(),
  published: z.boolean(),
  platforms: z.array(z.object({ platform: z.string().max(60), label: z.string().trim().min(1).max(80), url: z.union([z.literal(""), z.string().url("Each platform link must be a full https:// URL")]), enabled: z.boolean() })).max(20),
});
export type PageInput = z.input<typeof pageSchema>;

export async function savePage(id: string, input: PageInput): Promise<R> {
  try {
    const ctx = await requirePermission("records.write");
    const d = pageSchema.parse(input);
    const page = await db.reviewPage.findFirst({ where: { id, workspaceId: ctx.workspace.id } });
    if (!page) return { error: "Page not found." };
    const clash = await db.reviewPage.findFirst({ where: { slug: d.slug, NOT: { id } } });
    if (clash) return { error: "That slug is already used. Choose another." };
    await db.$transaction([
      db.reviewPage.update({ where: { id }, data: { ...d, logoUrl: d.logoUrl || null, utmCampaign: d.utmCampaign || null, platforms: undefined } }),
      db.reviewPagePlatform.deleteMany({ where: { pageId: id } }),
      db.reviewPagePlatform.createMany({ data: d.platforms.map((p, i) => ({ ...p, pageId: id, position: i, enabled: p.enabled && !!p.url })) }),
    ]);
    await activity(ctx.workspace.id, ctx.user.name, "updated", "review_page", id, `Updated review page ${d.name}`);
    revalidatePath(`/pages/${id}`);
    revalidatePath("/pages");
    return { ok: true };
  } catch (e) {
    return err(e);
  }
}

export async function createPage(fromId?: string): Promise<R> {
  try {
    const ctx = await requirePermission("records.write");
    const src = fromId ? await db.reviewPage.findFirst({ where: { id: fromId, workspaceId: ctx.workspace.id }, include: { platforms: true } }) : null;
    const base = (src?.slug ?? ctx.workspace.slug).replace(/-copy(-\d+)?$/, "");
    let slug = `${base}-${src ? "copy" : "page"}`;
    for (let i = 2; await db.reviewPage.findFirst({ where: { slug } }); i++) slug = `${base}-${src ? "copy" : "page"}-${i}`;
    const page = await db.reviewPage.create({
      data: {
        workspaceId: ctx.workspace.id,
        name: src ? `${src.name} (copy)` : "New review page",
        slug,
        published: false,
        ...(src
          ? { template: src.template, headline: src.headline, subtext: src.subtext, logoUrl: src.logoUrl, brandColor: src.brandColor, accentColor: src.accentColor, thankYou: src.thankYou, askRating: src.askRating, allowWritten: src.allowWritten, allowVideo: src.allowVideo, allowAudio: src.allowAudio, showCopyTool: src.showCopyTool, platforms: { create: src.platforms.map((p) => ({ platform: p.platform, label: p.label, url: p.url, enabled: p.enabled, position: p.position })) } }
          : { subtext: `Share your honest experience with ${ctx.workspace.name} and help other businesses make informed decisions.` }),
      },
    });
    revalidatePath("/pages");
    return { ok: true, id: page.id };
  } catch (e) {
    return err(e);
  }
}

export async function deletePage(id: string): Promise<R> {
  try {
    const ctx = await requirePermission("records.write");
    const count = await db.reviewPage.count({ where: { workspaceId: ctx.workspace.id } });
    if (count <= 1) return { error: "Keep at least one review page." };
    await db.reviewPage.deleteMany({ where: { id, workspaceId: ctx.workspace.id } });
    revalidatePath("/pages");
    return { ok: true };
  } catch (e) {
    return err(e);
  }
}
