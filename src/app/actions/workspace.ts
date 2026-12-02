"use server";

import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getCtx, requirePermission, requireUser } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { clearDemo, seedDemo } from "@/lib/server/demo-data";
import { activity, audit } from "@/lib/server/log";
import { WORKSPACE_COOKIE } from "@/lib/session";
import { ROLES, rankOf } from "@/lib/roles";
import { DEFAULT_TEMPLATES } from "@/lib/defaults";

const err = (e: unknown) => ({ error: e instanceof Error ? e.message : "Something went wrong." });

export async function switchWorkspace(id: string) {
  const user = await requireUser();
  const m = await db.workspaceMember.findUnique({ where: { workspaceId_userId: { workspaceId: id, userId: user.id } } });
  if (!m && !user.isSuperAdmin) return;
  (await cookies()).set(WORKSPACE_COOKIE, id, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 31536000 });
  revalidatePath("/", "layout");
}

export async function setDemoMode(on: boolean) {
  const ctx = await requirePermission("campaigns.approve");
  await db.workspace.update({ where: { id: ctx.workspace.id }, data: { demoMode: on } });
  await audit(ctx.workspace.id, ctx.user.id, on ? "demo_mode_on" : "demo_mode_off");
  revalidatePath("/", "layout");
}

export async function setTestMode(on: boolean) {
  const ctx = await requirePermission("workspace.manage");
  await db.workspace.update({ where: { id: ctx.workspace.id }, data: { testMode: on } });
  await audit(ctx.workspace.id, ctx.user.id, on ? "test_mode_on" : "test_mode_off");
  revalidatePath("/", "layout");
}

export async function clearDemoData(): Promise<{ ok?: boolean; error?: string }> {
  try {
    const ctx = await requirePermission("workspace.manage");
    await clearDemo(db, ctx.workspace.id);
    await db.workspace.update({ where: { id: ctx.workspace.id }, data: { demoMode: false } });
    await audit(ctx.workspace.id, ctx.user.id, "demo_data_cleared");
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (e) {
    return err(e);
  }
}

export async function reloadDemoData(): Promise<{ ok?: boolean; error?: string }> {
  try {
    const ctx = await requirePermission("workspace.manage");
    await clearDemo(db, ctx.workspace.id);
    await db.appSetting.deleteMany({ where: { workspaceId: ctx.workspace.id, key: "demo_cleared" } });
    await seedDemo(db, ctx.workspace.id);
    await db.workspace.update({ where: { id: ctx.workspace.id }, data: { demoMode: true } });
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (e) {
    return err(e);
  }
}

export async function updateWorkspace(input: { name: string; brandColor: string; accentColor: string; timezone: string; logoUrl?: string }): Promise<{ ok?: boolean; error?: string }> {
  try {
    const ctx = await requirePermission("workspace.manage");
    const d = z.object({ name: z.string().trim().min(2).max(80), brandColor: z.string().regex(/^#[0-9a-fA-F]{6}$/), accentColor: z.string().regex(/^#[0-9a-fA-F]{6}$/), timezone: z.string().max(60), logoUrl: z.string().url().or(z.literal("")).optional() }).parse(input);
    await db.workspace.update({ where: { id: ctx.workspace.id }, data: { ...d, logoUrl: d.logoUrl || null } });
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (e) {
    return err(e);
  }
}

/** New client workspace with its own data. Directory listings and default templates are created for it. */
export async function createWorkspace(input: { name: string; slug: string }): Promise<{ ok?: boolean; error?: string; id?: string }> {
  try {
    const user = await requireUser();
    const ctx = await getCtx();
    if (!user.isSuperAdmin && rankOf(ctx.role) < 80) throw new Error("Only owners can create workspaces.");
    const d = z.object({ name: z.string().trim().min(2).max(80), slug: z.string().trim().toLowerCase().regex(/^[a-z0-9-]{3,40}$/, "Slug: 3-40 lowercase letters, numbers or dashes") }).parse(input);
    if (await db.workspace.findUnique({ where: { slug: d.slug } })) throw new Error("That slug is taken.");
    const ws = await db.workspace.create({ data: { name: d.name, slug: d.slug, demoMode: false, testMode: true, members: { create: { userId: user.id, role: "owner" } } } });
    await db.businessProfile.create({ data: { workspaceId: ws.id, companyName: d.name } });
    const platforms = await db.platformDirectory.findMany();
    await db.businessListing.createMany({ data: platforms.map((p) => ({ workspaceId: ws.id, platformId: p.id, priority: p.defaultPriority, registrationUrl: p.registrationUrl })) });
    await db.communicationTemplate.createMany({ data: DEFAULT_TEMPLATES.map((t) => ({ ...t, body: t.body, workspaceId: ws.id, approval: t.channel === "whatsapp" ? "pending" : "not_required" })) });
    await db.reviewPage.create({ data: { workspaceId: ws.id, name: `${d.name} reviews`, slug: d.slug, subtext: `Share your honest experience with ${d.name} and help other businesses make informed decisions.` } });
    await audit(ws.id, user.id, "workspace_created", d.slug);
    revalidatePath("/workspaces");
    return { ok: true, id: ws.id };
  } catch (e) {
    return err(e);
  }
}

export async function archiveWorkspace(id: string): Promise<{ ok?: boolean; error?: string }> {
  try {
    const user = await requireUser();
    const m = await db.workspaceMember.findUnique({ where: { workspaceId_userId: { workspaceId: id, userId: user.id } } });
    if (!user.isSuperAdmin && m?.role !== "owner") throw new Error("Only the owner can archive a workspace.");
    await db.workspace.update({ where: { id }, data: { archivedAt: new Date() } });
    await audit(id, user.id, "workspace_archived");
    revalidatePath("/workspaces");
    return { ok: true };
  } catch (e) {
    return err(e);
  }
}

/** Adds a team member. New users get a temporary password shown once to the inviting admin. */
export async function addMember(input: { email: string; name: string; role: string; title?: string }): Promise<{ ok?: boolean; error?: string; tempPassword?: string }> {
  try {
    const ctx = await requirePermission("workspace.manage");
    const d = z.object({ email: z.string().email(), name: z.string().trim().min(2), role: z.enum(ROLES.map((r) => r.id) as [string, ...string[]]), title: z.string().max(80).optional() }).parse(input);
    if (d.role === "super_admin" && !ctx.user.isSuperAdmin) throw new Error("Only a super admin can grant super admin.");
    let user = await db.user.findUnique({ where: { email: d.email.toLowerCase() } });
    let tempPassword: string | undefined;
    if (!user) {
      tempPassword = `Mao-${Math.random().toString(36).slice(2, 8)}-${Math.random().toString(36).slice(2, 8)}`;
      user = await db.user.create({ data: { email: d.email.toLowerCase(), name: d.name, passwordHash: await bcrypt.hash(tempPassword, 12) } });
    }
    await db.workspaceMember.upsert({ where: { workspaceId_userId: { workspaceId: ctx.workspace.id, userId: user.id } }, create: { workspaceId: ctx.workspace.id, userId: user.id, role: d.role === "super_admin" ? "owner" : d.role, title: d.title }, update: { role: d.role === "super_admin" ? "owner" : d.role, title: d.title } });
    await activity(ctx.workspace.id, ctx.user.name, "added", "member", user.id, `Added ${d.name} as ${d.role}`);
    await audit(ctx.workspace.id, ctx.user.id, "member_added", d.email, { role: d.role });
    revalidatePath("/team");
    return { ok: true, tempPassword };
  } catch (e) {
    return err(e);
  }
}

export async function updateMember(memberId: string, role: string): Promise<{ ok?: boolean; error?: string }> {
  try {
    const ctx = await requirePermission("workspace.manage");
    if (!ROLES.some((r) => r.id === role) || role === "super_admin") throw new Error("Invalid role.");
    const m = await db.workspaceMember.findFirst({ where: { id: memberId, workspaceId: ctx.workspace.id } });
    if (!m) throw new Error("Member not found.");
    if (m.userId === ctx.user.id) throw new Error("You cannot change your own role.");
    await db.workspaceMember.update({ where: { id: memberId }, data: { role } });
    await audit(ctx.workspace.id, ctx.user.id, "member_role_changed", m.userId, { role });
    revalidatePath("/team");
    return { ok: true };
  } catch (e) {
    return err(e);
  }
}

export async function removeMember(memberId: string): Promise<{ ok?: boolean; error?: string }> {
  try {
    const ctx = await requirePermission("workspace.manage");
    const m = await db.workspaceMember.findFirst({ where: { id: memberId, workspaceId: ctx.workspace.id } });
    if (!m) throw new Error("Member not found.");
    if (m.userId === ctx.user.id) throw new Error("You cannot remove yourself.");
    await db.workspaceMember.delete({ where: { id: memberId } });
    await audit(ctx.workspace.id, ctx.user.id, "member_removed", m.userId);
    revalidatePath("/team");
    return { ok: true };
  } catch (e) {
    return err(e);
  }
}

export async function saveSetting(key: string, value: unknown): Promise<{ ok?: boolean; error?: string }> {
  const ctx = await requirePermission("workspace.manage");
  const allowed = ["retention_days", "token_days", "max_follow_ups", "frequency_days", "notification_prefs", "pipeline_labels"];
  if (!allowed.includes(key)) return { error: "Unknown setting" };
  await db.appSetting.upsert({ where: { workspaceId_key: { workspaceId: ctx.workspace.id, key } }, create: { workspaceId: ctx.workspace.id, key, value: value as object }, update: { value: value as object } });
  revalidatePath("/settings");
  return { ok: true };
}
