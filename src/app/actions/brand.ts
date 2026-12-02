"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requirePermission } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { activity } from "@/lib/server/log";

type R = { ok?: boolean; error?: string; id?: string };
const err = (e: unknown): R => ({ error: e instanceof Error ? (e instanceof z.ZodError ? e.issues[0]?.message ?? "Invalid input" : e.message) : "Something went wrong." });
const url = z.union([z.literal(""), z.string().trim().url("Links must start with https://")]);

export async function saveListing(id: string, input: Record<string, unknown>): Promise<R> {
  try {
    const ctx = await requirePermission("records.write");
    const d = z
      .object({
        status: z.enum(["not_started", "in_progress", "submitted", "awaiting_verification", "active", "needs_updating", "rejected", "not_eligible"]),
        verification: z.enum(["verified", "verification_required", "unverified"]),
        profileUrl: url,
        reviewUrl: url,
        publicReviewsUrl: url,
        registrationUrl: url,
        priority: z.coerce.number().int().min(1).max(5),
        completion: z.coerce.number().int().min(0).max(100),
        reviewCount: z.union([z.literal(""), z.coerce.number().int().min(0)]),
        rating: z.union([z.literal(""), z.coerce.number().min(0).max(5)]),
        notes: z.string().max(4000),
      })
      .parse(input);
    const l = await db.businessListing.findFirst({ where: { id, workspaceId: ctx.workspace.id }, include: { platform: true } });
    if (!l) return { error: "Listing not found." };
    await db.businessListing.update({
      where: { id },
      data: { ...d, profileUrl: d.profileUrl || null, reviewUrl: d.reviewUrl || null, publicReviewsUrl: d.publicReviewsUrl || null, registrationUrl: d.registrationUrl || null, reviewCount: d.reviewCount === "" ? null : d.reviewCount, rating: d.rating === "" ? null : d.rating, notes: d.notes || null },
    });
    await activity(ctx.workspace.id, ctx.user.name, "updated", "listing", id, `Updated ${l.platform.name} listing`);
    revalidatePath(`/listings/${id}`);
    revalidatePath("/listings");
    return { ok: true };
  } catch (e) {
    return err(e);
  }
}

export async function verifyListing(id: string, result: "verified" | "not_found" | "mismatch", notes: string): Promise<R> {
  try {
    const ctx = await requirePermission("records.write");
    const l = await db.businessListing.findFirst({ where: { id, workspaceId: ctx.workspace.id }, include: { platform: true } });
    if (!l) return { error: "Listing not found." };
    if (result === "verified" && !l.profileUrl) return { error: "Add the profile URL before marking it verified." };
    await db.listingVerification.create({ data: { listingId: id, result, checkedUrl: l.profileUrl, notes, checkedBy: ctx.user.name } });
    await db.businessListing.update({ where: { id }, data: { verification: result === "verified" ? "verified" : "verification_required", lastVerifiedAt: new Date(), ...(result === "verified" && l.status !== "active" ? { status: "active" } : {}) } });
    await activity(ctx.workspace.id, ctx.user.name, "verified", "listing", id, `${l.platform.name}: ${result.replace("_", " ")}`);
    revalidatePath(`/listings/${id}`);
    return { ok: true };
  } catch (e) {
    return err(e);
  }
}

export async function createListingTask(id: string): Promise<R> {
  try {
    const ctx = await requirePermission("records.write");
    const l = await db.businessListing.findFirst({ where: { id, workspaceId: ctx.workspace.id }, include: { platform: true } });
    if (!l) return { error: "Listing not found." };
    await db.task.create({ data: { workspaceId: ctx.workspace.id, title: `${l.platform.name}: ${l.status === "not_started" ? "create the listing" : l.verification !== "verified" ? "verify the profile and review links" : "update the listing"}`, relatedType: "listing", relatedId: id, priority: l.priority <= 2 ? "high" : "normal" } });
    revalidatePath("/tasks");
    return { ok: true };
  } catch (e) {
    return err(e);
  }
}

/** Adds the listing's review link as a destination on every review page of the workspace. */
export async function addListingToPages(id: string): Promise<R> {
  try {
    const ctx = await requirePermission("records.write");
    const l = await db.businessListing.findFirst({ where: { id, workspaceId: ctx.workspace.id }, include: { platform: true } });
    if (!l?.reviewUrl) return { error: "Add a review URL first." };
    const pages = await db.reviewPage.findMany({ where: { workspaceId: ctx.workspace.id }, include: { platforms: true } });
    for (const p of pages) {
      const ex = p.platforms.find((x) => x.platform === l.platform.key);
      if (ex) await db.reviewPagePlatform.update({ where: { id: ex.id }, data: { url: l.reviewUrl, enabled: true } });
      else await db.reviewPagePlatform.create({ data: { pageId: p.id, platform: l.platform.key, label: `Review us on ${l.platform.name}`, url: l.reviewUrl, position: p.platforms.length } });
    }
    revalidatePath("/pages");
    return { ok: true };
  } catch (e) {
    return err(e);
  }
}

export async function addCustomPlatform(input: { name: string; homepage: string; category: string; supportsReviews: boolean; notes?: string }): Promise<R> {
  try {
    const ctx = await requirePermission("records.write");
    const d = z.object({ name: z.string().trim().min(2).max(80), homepage: z.string().url(), category: z.string().max(40), supportsReviews: z.boolean(), notes: z.string().max(1000).optional() }).parse(input);
    const key = `custom_${ctx.workspace.id.slice(-6)}_${d.name.toLowerCase().replace(/[^a-z0-9]+/g, "_").slice(0, 30)}`;
    const p = await db.platformDirectory.upsert({ where: { key }, create: { key, name: d.name, homepage: d.homepage, category: d.category, supportsReviews: d.supportsReviews, countryEligibility: "Verification Required", notes: d.notes, source: `Added by ${ctx.user.name}` }, update: {} });
    const l = await db.businessListing.upsert({ where: { workspaceId_platformId: { workspaceId: ctx.workspace.id, platformId: p.id } }, create: { workspaceId: ctx.workspace.id, platformId: p.id }, update: {} });
    revalidatePath("/listings");
    return { ok: true, id: l.id };
  } catch (e) {
    return err(e);
  }
}

export async function saveBrandProfile(input: Record<string, unknown>): Promise<R> {
  try {
    const ctx = await requirePermission("records.write");
    const list = (v: unknown) => String(v ?? "").split(/\n|,/).map((s) => s.trim()).filter(Boolean);
    const str = (v: unknown, max = 2000) => (String(v ?? "").trim().slice(0, max) || null);
    const socials = String(input.socialProfiles ?? "")
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean)
      .map((l) => {
        const [platform, u, v] = l.split("|").map((x) => x.trim());
        return { platform, url: u, verified: v === "verified" };
      });
    const descriptions = JSON.parse(String(input.descriptions ?? "[]"));
    await db.businessProfile.update({
      where: { workspaceId: ctx.workspace.id },
      data: {
        companyName: str(input.companyName, 160) ?? ctx.workspace.name,
        legalName: str(input.legalName, 160),
        tagline: str(input.tagline, 200),
        shortDescription: str(input.shortDescription, 300),
        description: str(input.description, 5000),
        website: str(input.website, 300),
        email: str(input.email, 200),
        phone: str(input.phone, 60),
        address: str(input.address, 300),
        city: str(input.city, 100),
        country: str(input.country, 100),
        postalCode: str(input.postalCode, 20),
        hours: str(input.hours, 300),
        logoUrl: str(input.logoUrl, 500),
        founderName: str(input.founderName, 120),
        founderTitle: str(input.founderTitle, 120),
        foundingYear: input.foundingYear ? Number(input.foundingYear) : null,
        brandColors: list(input.brandColors),
        services: list(input.services),
        serviceCategories: list(input.serviceCategories),
        industries: list(input.industries),
        markets: list(input.markets),
        certifications: list(input.certifications),
        awards: list(input.awards),
        socialProfiles: socials,
        descriptions,
      },
    });
    await activity(ctx.workspace.id, ctx.user.name, "updated", "brand_profile", null, "Updated the brand profile");
    revalidatePath("/brand");
    return { ok: true };
  } catch (e) {
    return err(e);
  }
}
