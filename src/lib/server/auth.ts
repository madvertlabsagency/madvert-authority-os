import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { can, type PERMISSIONS } from "@/lib/roles";
import { decrypt, encrypt, SESSION_COOKIE, SESSION_DAYS, WORKSPACE_COOKIE, type SessionPayload } from "@/lib/session";
import { db } from "./db";

export async function createSession(payload: SessionPayload) {
  (await cookies()).set(SESSION_COOKIE, await encrypt(payload), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DAYS * 86400,
  });
}

export async function deleteSession() {
  const c = await cookies();
  c.delete(SESSION_COOKIE);
}

export const getUser = cache(async () => {
  const session = await decrypt((await cookies()).get(SESSION_COOKIE)?.value);
  if (!session?.userId) return null;
  return db.user.findUnique({ where: { id: session.userId }, select: { id: true, name: true, email: true, isSuperAdmin: true } });
});

export async function requireUser() {
  const user = await getUser();
  if (!user) redirect("/login");
  return user;
}

export type Ctx = {
  user: { id: string; name: string; email: string; isSuperAdmin: boolean };
  workspace: { id: string; name: string; slug: string; demoMode: boolean; testMode: boolean; brandColor: string; accentColor: string; logoUrl: string | null; timezone: string };
  role: string;
  /** Prisma where-fragment that hides demo rows when Demo Mode is off. */
  demo: { isDemo?: boolean };
};

/**
 * Resolves the signed-in user and their current workspace. Every page, server action and API route
 * goes through this, so a user can never read or write another workspace's data.
 */
export const getCtx = cache(async (): Promise<Ctx> => {
  const user = await requireUser();
  const wanted = (await cookies()).get(WORKSPACE_COOKIE)?.value;
  const memberships = await db.workspaceMember.findMany({ where: { userId: user.id, workspace: { archivedAt: null } }, include: { workspace: true }, orderBy: { invitedAt: "asc" } });
  let m = memberships.find((x) => x.workspaceId === wanted) ?? memberships[0];
  if (!m && user.isSuperAdmin) {
    const ws = await db.workspace.findFirst({ where: { archivedAt: null }, orderBy: { createdAt: "asc" } });
    if (ws) m = { workspace: ws, workspaceId: ws.id, role: "super_admin" } as (typeof memberships)[number];
  }
  if (!m) redirect("/login?error=no-workspace");
  const role = user.isSuperAdmin ? "super_admin" : m.role;
  const w = m.workspace;
  return {
    user,
    role,
    workspace: { id: w.id, name: w.name, slug: w.slug, demoMode: w.demoMode, testMode: w.testMode, brandColor: w.brandColor, accentColor: w.accentColor, logoUrl: w.logoUrl, timezone: w.timezone },
    demo: w.demoMode ? {} : { isDemo: false },
  };
});

export async function requirePermission(permission: keyof typeof PERMISSIONS) {
  const ctx = await getCtx();
  if (!can(ctx.role, permission)) throw new Error("You do not have permission to do this.");
  return ctx;
}
