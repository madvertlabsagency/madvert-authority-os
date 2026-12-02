"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { INTEGRATIONS } from "@/lib/defaults";
import { requirePermission } from "@/lib/server/auth";
import { open, seal } from "@/lib/server/crypto";
import { db } from "@/lib/server/db";
import { audit } from "@/lib/server/log";
import { dispatchWebhook, WEBHOOK_EVENTS } from "@/lib/server/webhooks";

type R = { ok?: boolean; error?: string; status?: string; message?: string; secret?: string };
const msg = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong.");
const def = (key: string) => INTEGRATIONS.find((i) => i.key === key);

/** Saves non-secret settings and seals secrets server-side. A blank secret keeps the stored one. Saving never marks anything connected. */
export async function saveIntegration(provider: string, input: { config: Record<string, string>; secrets: Record<string, string> }): Promise<R> {
  try {
    const ctx = await requirePermission("workspace.manage");
    const d = def(provider);
    if (!d) return { error: "Unknown integration." };
    const config = Object.fromEntries((d.fields as readonly string[]).map((f) => [f, String(input.config[f] ?? "").trim().slice(0, 500)]));
    const prev = await db.integrationConfig.findUnique({ where: { workspaceId_provider: { workspaceId: ctx.workspace.id, provider } } });
    const old = prev?.secretEnc ? (JSON.parse(open(prev.secretEnc)) as Record<string, string>) : {};
    const secrets = Object.fromEntries((d.secrets as readonly string[]).map((s) => [s, String(input.secrets[s] ?? "").trim() || old[s] || ""]));
    const complete = Object.values(secrets).every(Boolean);
    await db.integrationConfig.upsert({
      where: { workspaceId_provider: { workspaceId: ctx.workspace.id, provider } },
      create: { workspaceId: ctx.workspace.id, provider, config, secretEnc: seal(JSON.stringify(secrets)), status: "configuration_required" },
      update: { config, secretEnc: seal(JSON.stringify(secrets)), status: "configuration_required", lastError: complete ? "Saved. Run Test connection to confirm it works." : "Some credentials are missing." },
    });
    await audit(ctx.workspace.id, ctx.user.id, "integration.saved", provider, {});
    revalidatePath("/integrations");
    return { ok: true, status: "configuration_required" };
  } catch (e) {
    return { error: msg(e) };
  }
}

async function probe(provider: string, c: Record<string, string>, s: Record<string, string>): Promise<{ ok: boolean; message: string; unsupported?: boolean }> {
  const j = async (r: Response) => { try { return JSON.stringify(await r.json()).slice(0, 200); } catch { return ""; } };
  const bearer = (k: string) => ({ Authorization: `Bearer ${k}` });
  const t = AbortSignal.timeout(10000);
  switch (provider) {
    case "resend": { const r = await fetch("https://api.resend.com/domains", { headers: bearer(s.api_key), signal: t }); return { ok: r.ok, message: r.ok ? "Resend accepted the API key." : `Resend returned ${r.status} ${await j(r)}` }; }
    case "openai": { const r = await fetch("https://api.openai.com/v1/models", { headers: bearer(s.api_key), signal: t }); return { ok: r.ok, message: r.ok ? "OpenAI accepted the API key." : `OpenAI returned ${r.status}` }; }
    case "gemini": { const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(s.api_key)}`, { signal: t }); return { ok: r.ok, message: r.ok ? "Gemini accepted the API key." : `Gemini returned ${r.status}` }; }
    case "perplexity": { const r = await fetch("https://api.perplexity.ai/chat/completions", { method: "POST", headers: { ...bearer(s.api_key), "content-type": "application/json" }, body: JSON.stringify({ model: c.model || "sonar", max_tokens: 1, messages: [{ role: "user", content: "ping" }] }), signal: t }); return { ok: r.ok, message: r.ok ? "Perplexity accepted the API key." : `Perplexity returned ${r.status}` }; }
    case "twilio": { const r = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(c.account_sid)}.json`, { headers: { Authorization: `Basic ${Buffer.from(`${c.account_sid}:${s.auth_token}`).toString("base64")}` }, signal: t }); return { ok: r.ok, message: r.ok ? "Twilio account reached." : `Twilio returned ${r.status}` }; }
    case "whatsapp_cloud": { const r = await fetch(`https://graph.facebook.com/v21.0/${encodeURIComponent(c.phone_number_id)}?fields=display_phone_number,verified_name`, { headers: bearer(s.access_token), signal: t }); return { ok: r.ok, message: r.ok ? `WhatsApp number reached: ${await j(r)}` : `Meta returned ${r.status} ${await j(r)}` }; }
    case "gohighlevel": { const r = await fetch(`https://services.leadconnectorhq.com/locations/${encodeURIComponent(c.location_id)}`, { headers: { ...bearer(s.api_key), Version: "2021-07-28" }, signal: t }); return { ok: r.ok, message: r.ok ? "GoHighLevel location reached." : `GoHighLevel returned ${r.status}` }; }
    case "ahrefs": { const r = await fetch("https://api.ahrefs.com/v3/subscription-info/limits-and-usage", { headers: bearer(s.api_key), signal: t }); return { ok: r.ok, message: r.ok ? "Ahrefs accepted the API key." : `Ahrefs returned ${r.status}` }; }
    case "semrush": { const r = await fetch(`https://www.semrush.com/users/countapiunits.html?key=${encodeURIComponent(s.api_key)}`, { signal: t }); const txt = await r.text(); const ok = r.ok && /^\d+$/.test(txt.trim()); return { ok, message: ok ? `Semrush key valid, ${txt.trim()} API units left.` : `Semrush returned ${r.status}` }; }
    case "supabase": { const r = await fetch(`${c.url.replace(/\/$/, "")}/storage/v1/bucket/${encodeURIComponent(c.bucket)}`, { headers: { ...bearer(s.service_role_key), apikey: s.service_role_key }, signal: t }); return { ok: r.ok, message: r.ok ? "Storage bucket reached." : `Supabase returned ${r.status}` }; }
    case "slack":
    case "make":
    case "zapier":
    case "n8n": {
      if (!/^https:\/\//.test(s.webhook_url)) return { ok: false, message: "Webhook URL must start with https://" };
      const r = await fetch(s.webhook_url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(provider === "slack" ? { text: "MADVERT Authority OS connection test." } : { event: "test", message: "MADVERT Authority OS connection test." }), signal: t });
      return { ok: r.ok, message: r.ok ? "Test event delivered." : `Endpoint returned ${r.status}` };
    }
    default:
      return { ok: false, unsupported: true, message: "This integration needs an OAuth connection that is not built yet. Credentials are stored but nothing syncs." };
  }
}

/** Performs a real API call. Only a successful call sets the status to connected. */
export async function testIntegration(provider: string): Promise<R> {
  try {
    const ctx = await requirePermission("workspace.manage");
    const cfg = await db.integrationConfig.findUnique({ where: { workspaceId_provider: { workspaceId: ctx.workspace.id, provider } } });
    if (!cfg?.secretEnc) return { error: "Save the credentials first." };
    const s = JSON.parse(open(cfg.secretEnc)) as Record<string, string>;
    if (Object.values(s).some((v) => !v)) return { error: "Some credentials are missing." };
    let res: Awaited<ReturnType<typeof probe>>;
    try {
      res = await probe(provider, cfg.config as Record<string, string>, s);
    } catch (e) {
      res = { ok: false, message: `Could not reach the service: ${msg(e)}` };
    }
    const status = res.ok ? "connected" : res.unsupported ? "unsupported" : "error";
    await db.integrationConfig.update({ where: { id: cfg.id }, data: { status, lastTestAt: new Date(), lastError: res.ok ? null : res.message } });
    await audit(ctx.workspace.id, ctx.user.id, "integration.tested", provider, { ok: res.ok });
    revalidatePath("/integrations");
    return { ok: res.ok, status, message: res.message };
  } catch (e) {
    return { error: msg(e) };
  }
}

export async function disconnectIntegration(provider: string): Promise<R> {
  try {
    const ctx = await requirePermission("workspace.manage");
    await db.integrationConfig.deleteMany({ where: { workspaceId: ctx.workspace.id, provider } });
    await audit(ctx.workspace.id, ctx.user.id, "integration.disconnected", provider, {});
    revalidatePath("/integrations");
    return { ok: true };
  } catch (e) {
    return { error: msg(e) };
  }
}

export async function createWebhook(input: { name: string; url: string; events: string[] }): Promise<R> {
  try {
    const ctx = await requirePermission("workspace.manage");
    const d = z.object({ name: z.string().trim().min(2).max(80), url: z.string().url().startsWith("https://", "Use an https:// URL"), events: z.array(z.enum(WEBHOOK_EVENTS)).min(1, "Pick at least one event") }).parse(input);
    const secret = randomBytes(24).toString("hex");
    await db.webhook.create({ data: { workspaceId: ctx.workspace.id, name: d.name, url: d.url, events: d.events, secretEnc: seal(secret) } });
    await audit(ctx.workspace.id, ctx.user.id, "webhook.created", d.url, {});
    revalidatePath("/integrations");
    return { ok: true, secret };
  } catch (e) {
    return { error: e instanceof z.ZodError ? e.issues[0]?.message : msg(e) };
  }
}

export async function deleteWebhook(id: string): Promise<R> {
  try {
    const ctx = await requirePermission("workspace.manage");
    await db.webhook.deleteMany({ where: { id, workspaceId: ctx.workspace.id } });
    revalidatePath("/integrations");
    return { ok: true };
  } catch (e) {
    return { error: msg(e) };
  }
}

export async function testWebhook(id: string): Promise<R> {
  try {
    const ctx = await requirePermission("workspace.manage");
    const h = await db.webhook.findFirst({ where: { id, workspaceId: ctx.workspace.id } });
    if (!h) return { error: "Webhook not found." };
    await db.webhook.update({ where: { id }, data: { events: [...new Set([...h.events, "test"])] } });
    await dispatchWebhook(ctx.workspace.id, "test", { message: "Test event from MADVERT Authority OS" });
    await db.webhook.update({ where: { id }, data: { events: h.events } });
    const after = await db.webhook.findUnique({ where: { id } });
    revalidatePath("/integrations");
    return { ok: !!after?.lastStatus && after.lastStatus < 300, message: `Endpoint answered ${after?.lastStatus || "nothing"}` };
  } catch (e) {
    return { error: msg(e) };
  }
}
