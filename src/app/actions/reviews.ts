"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requirePermission } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { activity } from "@/lib/server/log";
import { fireTrigger } from "@/lib/server/automation";

const err = (e: unknown) => ({ error: e instanceof Error ? e.message : "Something went wrong." });

async function own(id: string) {
  const ctx = await requirePermission("records.write");
  const r = await db.review.findFirst({ where: { id, workspaceId: ctx.workspace.id } });
  if (!r) throw new Error("Review not found.");
  return { ctx, r };
}

export async function saveResponse(reviewId: string, body: string, posted: boolean): Promise<{ ok?: boolean; error?: string }> {
  try {
    const { ctx } = await own(reviewId);
    const text = z.string().trim().min(2).max(4000).parse(body);
    await db.reviewResponse.create({ data: { reviewId, body: text, status: posted ? "posted" : "draft", author: ctx.user.name } });
    await db.review.update({ where: { id: reviewId }, data: { responseStatus: posted ? "responded" : "draft", flagged: posted ? false : undefined } });
    await activity(ctx.workspace.id, ctx.user.name, posted ? "responded" : "drafted", "review", reviewId, posted ? "Marked a review reply as posted" : "Drafted a review reply");
    revalidatePath(`/reviews/${reviewId}`);
    revalidatePath("/inbox");
    return { ok: true };
  } catch (e) {
    return err(e);
  }
}

export async function setReviewFields(reviewId: string, data: { flagged?: boolean; assignee?: string | null; verification?: "unverified" | "verified"; internalNotes?: string; sentiment?: string }): Promise<{ ok?: boolean; error?: string }> {
  try {
    const { ctx } = await own(reviewId);
    await db.review.update({ where: { id: reviewId }, data });
    if (data.verification === "verified") {
      await activity(ctx.workspace.id, ctx.user.name, "verified", "review", reviewId, "Verified a review on its platform");
      const r = await db.review.findUnique({ where: { id: reviewId } });
      if (r?.contactId) {
        await db.contact.update({ where: { id: r.contactId }, data: { reviewStatus: "verified" } });
        await fireTrigger(ctx.workspace.id, "review_verified", r.contactId).catch(() => {});
        await db.reviewRequest.updateMany({ where: { contactId: r.contactId, workspaceId: ctx.workspace.id, stage: { notIn: ["opted_out"] } }, data: { stage: "verified", completedAt: new Date() } });
      }
    }
    revalidatePath(`/reviews/${reviewId}`);
    revalidatePath("/inbox");
    return { ok: true };
  } catch (e) {
    return err(e);
  }
}

/** Suggested reply drafted from the review itself (no AI provider needed). Always edited by a person before posting. */
export async function suggestReply(reviewId: string) {
  const { ctx, r } = await own(reviewId);
  const first = r.reviewerName.split(" ")[0];
  const brand = ctx.workspace.name;
  const rating = r.rating ? Number(r.rating) : null;
  if (rating != null && rating <= 3)
    return `Hi ${first}, thank you for taking the time to share this. We are sorry the experience did not meet your expectations${r.service ? ` with ${r.service}` : ""}. We would like to understand what happened and make it right. Could you reach us at team@madvertlabs.com so we can follow up personally?\n\n${brand}`;
  return `Thank you, ${first}! We really appreciate your kind words${r.service ? ` about our ${r.service} work` : ""}. It was a pleasure working with you, and we look forward to helping you grow further.\n\n${brand}`;
}
