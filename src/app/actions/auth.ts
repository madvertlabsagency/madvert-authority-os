"use server";

import bcrypt from "bcryptjs";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createSession, deleteSession, getUser } from "@/lib/server/auth";
import { hashToken, newToken } from "@/lib/server/crypto";
import { db } from "@/lib/server/db";
import { sendEmail } from "@/lib/server/email";
import { audit } from "@/lib/server/log";
import { rateLimit } from "@/lib/server/rate-limit";

const ip = async () => (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "local";

export async function login(_: unknown, form: FormData): Promise<{ error?: string }> {
  const parsed = z.object({ email: z.string().email(), password: z.string().min(1) }).safeParse({ email: String(form.get("email") ?? "").toLowerCase().trim(), password: form.get("password") });
  if (!parsed.success) return { error: "Enter your email and password." };
  if (!(await rateLimit(`login:${await ip()}`, 10, 900)) || !(await rateLimit(`login:${parsed.data.email}`, 8, 900))) return { error: "Too many attempts. Try again in 15 minutes." };
  const user = await db.user.findUnique({ where: { email: parsed.data.email } });
  const ok = user ? await bcrypt.compare(parsed.data.password, user.passwordHash) : await bcrypt.compare(parsed.data.password, "$2a$12$invalidinvalidinvalidinvalidinvalidinvalidinvalidinvali");
  if (!user || !ok) {
    await audit(null, user?.id ?? null, "login_failed", parsed.data.email, { ip: await ip() });
    return { error: "Email or password is incorrect." };
  }
  await db.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
  await createSession({ userId: user.id, name: user.name, email: user.email });
  await audit(null, user.id, "login", user.email, { ip: await ip() });
  const next = String(form.get("next") ?? "/");
  redirect(next.startsWith("/") && !next.startsWith("//") ? next : "/");
}

export async function logout() {
  const u = await getUser();
  if (u) await audit(null, u.id, "logout");
  await deleteSession();
  redirect("/login");
}

export async function requestReset(_: unknown, form: FormData): Promise<{ ok?: boolean; error?: string }> {
  const email = String(form.get("email") ?? "").toLowerCase().trim();
  if (!(await rateLimit(`reset:${await ip()}`, 5, 3600))) return { error: "Too many requests. Try again later." };
  const user = await db.user.findUnique({ where: { email } });
  if (user) {
    const t = newToken();
    await db.passwordReset.create({ data: { userId: user.id, tokenHash: t.hash, expiresAt: new Date(Date.now() + 3600_000) } });
    const link = `${process.env.APP_URL || "http://localhost:3400"}/reset/${t.token}`;
    const sent = await sendEmail({ to: [user.email], subject: "Reset your Authority OS password", text: `Hi ${user.name},\n\nUse this link within one hour to set a new password:\n${link}\n\nIf you did not ask for this, ignore this email.` });
    if (!sent.ok) console.warn(`[password reset] email not configured; reset link for ${user.email}: ${link}`);
    await audit(null, user.id, "password_reset_requested");
  }
  return { ok: true }; // same answer whether or not the email exists
}

export async function resetPassword(_: unknown, form: FormData): Promise<{ error?: string }> {
  const token = String(form.get("token") ?? "");
  const password = String(form.get("password") ?? "");
  if (password.length < 10) return { error: "Use at least 10 characters." };
  const row = await db.passwordReset.findUnique({ where: { tokenHash: hashToken(token) } });
  if (!row || row.usedAt || row.expiresAt < new Date()) return { error: "This link is invalid or has expired. Request a new one." };
  await db.$transaction([db.user.update({ where: { id: row.userId }, data: { passwordHash: await bcrypt.hash(password, 12) } }), db.passwordReset.update({ where: { id: row.id }, data: { usedAt: new Date() } })]);
  await audit(null, row.userId, "password_reset");
  redirect("/login?reset=1");
}
