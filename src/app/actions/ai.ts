"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requirePermission } from "@/lib/server/auth";
import { open } from "@/lib/server/crypto";
import { db } from "@/lib/server/db";
import { activity, notify } from "@/lib/server/log";

type R = { ok?: boolean; error?: string; id?: string };
const err = (e: unknown): R => ({ error: e instanceof z.ZodError ? (e.issues[0]?.message ?? "Invalid") : e instanceof Error ? e.message : "Something went wrong." });
const domainOf = (u: string) => {
  try {
    return new URL(u).hostname.replace(/^www\./, "");
  } catch {
    return u;
  }
};

const mSchema = z.object({
  platform: z.enum(["chatgpt", "google_ai_overviews", "google_ai_mode", "gemini", "perplexity", "copilot", "other"]),
  method: z.enum(["manual_consumer_ui", "api_model", "import"]),
  model: z.string().max(80).default(""),
  response: z.string().max(20000).default(""),
  brandMentioned: z.boolean(),
  mentionPosition: z.union([z.literal(""), z.coerce.number().int().min(1).max(50)]).default(""),
  competitorsMentioned: z.string().max(1000).default(""),
  mentionContext: z.string().max(2000).default(""),
  sentiment: z.union([z.literal(""), z.enum(["positive", "neutral", "negative"])]).default(""),
  location: z.string().max(80).default(""),
  citations: z.string().max(5000).default(""),
  measuredAt: z.string().default(""),
});
export type MeasurementInput = z.input<typeof mSchema>;

export async function addMeasurement(promptId: string, input: MeasurementInput): Promise<R> {
  try {
    const ctx = await requirePermission("intel.write");
    const d = mSchema.parse(input);
    const p = await db.aiPrompt.findFirst({ where: { id: promptId, workspaceId: ctx.workspace.id } });
    if (!p) return { error: "Prompt not found." };
    const site = (await db.businessProfile.findUnique({ where: { workspaceId: ctx.workspace.id } }))?.website ?? "";
    const own = domainOf(site);
    const urls = d.citations.split(/\s+/).filter((u) => /^https?:\/\//.test(u));
    const m = await db.aiMeasurement.create({
      data: {
        workspaceId: ctx.workspace.id,
        promptId,
        platform: d.platform,
        method: d.method,
        model: d.model || null,
        response: d.response || null,
        brandMentioned: d.brandMentioned,
        mentionPosition: d.mentionPosition === "" ? null : d.mentionPosition,
        competitorsMentioned: d.competitorsMentioned.split(",").map((s) => s.trim()).filter(Boolean),
        mentionContext: d.mentionContext || null,
        sentiment: d.sentiment || null,
        location: d.location || null,
        measuredAt: d.measuredAt ? new Date(d.measuredAt) : new Date(),
        citations: { create: urls.map((u) => ({ url: u.slice(0, 2000), domain: domainOf(u), isOwned: !!own && domainOf(u) === own })) },
      },
    });
    await activity(ctx.workspace.id, ctx.user.name, "measured", "ai_measurement", m.id, `AI measurement on ${d.platform}: ${d.brandMentioned ? "mentioned" : "not mentioned"}`);
    revalidatePath(`/ai/prompts/${promptId}`);
    revalidatePath("/ai");
    return { ok: true, id: m.id };
  } catch (e) {
    return err(e);
  }
}

/**
 * Runs the prompt through a connected model API and records the answer as an API measurement.
 * API answers are NOT the same as what people see in consumer ChatGPT, Gemini or Perplexity; they are labelled as such.
 */
export async function runApiCheck(promptId: string, provider: "openai" | "perplexity" | "gemini"): Promise<R> {
  try {
    const ctx = await requirePermission("intel.write");
    const p = await db.aiPrompt.findFirst({ where: { id: promptId, workspaceId: ctx.workspace.id } });
    if (!p) return { error: "Prompt not found." };
    const cfg = await db.integrationConfig.findUnique({ where: { workspaceId_provider: { workspaceId: ctx.workspace.id, provider } } });
    if (cfg?.status !== "connected" || !cfg.secretEnc) return { error: `Connect ${provider} in Integrations first.` };
    const key = (JSON.parse(open(cfg.secretEnc)) as { api_key: string }).api_key;
    const model = String((cfg.config as { model?: string }).model || (provider === "openai" ? "gpt-4o-mini" : provider === "perplexity" ? "sonar" : "gemini-1.5-flash"));
    let text = "";
    let cites: string[] = [];
    if (provider === "gemini") {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(key)}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ contents: [{ parts: [{ text: p.prompt }] }] }) });
      const j = (await r.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[]; error?: { message: string } };
      if (!r.ok) return { error: j.error?.message ?? `Gemini error ${r.status}` };
      text = j.candidates?.[0]?.content?.parts?.map((x) => x.text).join("") ?? "";
    } else {
      const url = provider === "openai" ? "https://api.openai.com/v1/chat/completions" : "https://api.perplexity.ai/chat/completions";
      const r = await fetch(url, { method: "POST", headers: { Authorization: `Bearer ${key}`, "content-type": "application/json" }, body: JSON.stringify({ model, messages: [{ role: "user", content: p.prompt }] }) });
      const j = (await r.json()) as { choices?: { message?: { content?: string } }[]; citations?: string[]; error?: { message: string } };
      if (!r.ok) return { error: j.error?.message ?? `${provider} error ${r.status}` };
      text = j.choices?.[0]?.message?.content ?? "";
      cites = j.citations ?? [];
    }
    const brand = ctx.workspace.name.toLowerCase().replace(/\s+/g, " ");
    const mentioned = text.toLowerCase().includes(brand) || text.toLowerCase().includes("madvertlabs");
    const comps = (await db.competitor.findMany({ where: { workspaceId: ctx.workspace.id, ...ctx.demo } })).filter((c) => text.toLowerCase().includes(c.name.toLowerCase())).map((c) => c.name);
    const res = await addMeasurement(promptId, { platform: provider === "openai" ? "chatgpt" : provider, method: "api_model", model, response: text, brandMentioned: mentioned, competitorsMentioned: comps.join(", "), citations: cites.join(" "), mentionContext: mentioned ? text.slice(Math.max(0, text.toLowerCase().indexOf(brand) - 120), text.toLowerCase().indexOf(brand) + 200) : "" });
    await notify(ctx.workspace.id, "ai_measurement", `AI check finished: ${mentioned ? "mentioned" : "not mentioned"}`, p.prompt, `/ai/prompts/${promptId}`);
    return res;
  } catch (e) {
    return err(e);
  }
}

export async function addCompetitorMetric(competitorId: string, input: { metric: string; value: string; source: string }): Promise<R> {
  try {
    const ctx = await requirePermission("intel.write");
    const d = z.object({ metric: z.enum(["reviews", "avg_rating", "listings", "mentions", "ai_mentions", "referring_domains", "case_studies"]), value: z.coerce.number().min(0), source: z.string().trim().min(2, "Name the source (e.g. checked on Clutch, 2 Dec)").max(200) }).parse(input);
    const c = await db.competitor.findFirst({ where: { id: competitorId, workspaceId: ctx.workspace.id } });
    if (!c) return { error: "Competitor not found." };
    await db.competitorMeasurement.create({ data: { competitorId, metric: d.metric, value: d.value, source: d.source } });
    revalidatePath(`/competitors/${competitorId}`);
    return { ok: true };
  } catch (e) {
    return err(e);
  }
}
