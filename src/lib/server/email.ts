import "server-only";
import { open } from "./crypto";
import { db } from "./db";

/**
 * Email delivery through Resend's HTTP API. The key comes from the workspace's Resend integration
 * (encrypted) or the RESEND_API_KEY environment variable. Nothing is sent without one.
 */
export type Mail = { to: string[]; subject: string; text: string; html?: string; replyTo?: string; from?: string };

export async function resendKey(workspaceId?: string) {
  if (workspaceId) {
    const cfg = await db.integrationConfig.findUnique({ where: { workspaceId_provider: { workspaceId, provider: "resend" } } });
    if (cfg?.status === "connected" && cfg.secretEnc) {
      const s = JSON.parse(open(cfg.secretEnc)) as { api_key?: string };
      const c = cfg.config as { from_email?: string };
      if (s.api_key) return { key: s.api_key, from: c.from_email };
    }
  }
  return process.env.RESEND_API_KEY ? { key: process.env.RESEND_API_KEY, from: process.env.EMAIL_FROM } : null;
}

export async function sendEmail(m: Mail, workspaceId?: string): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const k = await resendKey(workspaceId);
  if (!k) return { ok: false, error: "Email is not configured. Connect Resend in Integrations." };
  const from = m.from || k.from || "MADVERT LABS <team@madvertlabs.com>";
  const res = await fetch(process.env.RESEND_API_URL || "https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${k.key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from, to: m.to, subject: m.subject, text: m.text, html: m.html ?? brandedHtml(m.text), reply_to: m.replyTo }),
  });
  const body = (await res.json().catch(() => ({}))) as { id?: string; message?: string };
  if (!res.ok) return { ok: false, error: body.message || `Email provider returned ${res.status}` };
  return { ok: true, id: body.id ?? "" };
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
export function brandedHtml(text: string, brand = "MADVERT LABS") {
  const body = esc(text)
    .replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" style="color:#0090d6">$1</a>')
    .split(/\n{2,}/)
    .map((p) => `<p style="margin:0 0 14px;line-height:1.6">${p.replace(/\n/g, "<br>")}</p>`)
    .join("");
  return `<!doctype html><html><body style="margin:0;background:#f4f7fc;font-family:Arial,Helvetica,sans-serif;color:#0b1220"><table width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:28px 12px"><table width="560" cellpadding="0" cellspacing="0" style="max-width:560px;background:#fff;border-radius:14px;overflow:hidden;border:1px solid #e3e9f3"><tr><td style="background:linear-gradient(120deg,#00b4ff,#00e5ff,#795cff);height:5px"></td></tr><tr><td style="padding:26px 28px 6px;font-size:15px">${body}</td></tr><tr><td style="padding:14px 28px 24px;font-size:12px;color:#7a869c">${esc(brand)}</td></tr></table></td></tr></table></body></html>`;
}
