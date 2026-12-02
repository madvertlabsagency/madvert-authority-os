"use server";

import { getCtx } from "@/lib/server/auth";
import { ASSISTANT_RULES, factsText, weeklyPlan, workspaceFacts } from "@/lib/server/assistant";
import { open } from "@/lib/server/crypto";
import { db } from "@/lib/server/db";
import { rateLimit } from "@/lib/server/rate-limit";

export async function askAssistant(question: string, history: { role: "user" | "assistant"; content: string }[] = []): Promise<{ answer?: string; source?: "openai" | "gemini" | "rules"; error?: string }> {
  const ctx = await getCtx();
  const q = String(question ?? "").trim().slice(0, 2000);
  if (!q) return { error: "Ask a question." };
  if (!(await rateLimit(`assistant:${ctx.user.id}`, 60, 3600))) return { error: "Too many questions this hour." };
  const f = await workspaceFacts(ctx);
  const cfgs = await db.integrationConfig.findMany({ where: { workspaceId: ctx.workspace.id, status: "connected", provider: { in: ["openai", "gemini"] } } });
  const cfg = cfgs.find((c) => c.provider === "openai") ?? cfgs[0];
  if (cfg?.secretEnc) {
    const key = (JSON.parse(open(cfg.secretEnc)) as { api_key: string }).api_key;
    const model = String((cfg.config as { model?: string }).model || (cfg.provider === "openai" ? "gpt-4o-mini" : "gemini-1.5-flash"));
    const sys = `${ASSISTANT_RULES}\n\nWORKSPACE FACTS (JSON):\n${factsText(f)}`;
    const msgs = [...history.slice(-8).map((h) => ({ role: h.role, content: h.content.slice(0, 4000) })), { role: "user" as const, content: q }];
    try {
      if (cfg.provider === "openai") {
        const r = await fetch("https://api.openai.com/v1/chat/completions", { method: "POST", headers: { Authorization: `Bearer ${key}`, "content-type": "application/json" }, body: JSON.stringify({ model, temperature: 0.3, messages: [{ role: "system", content: sys }, ...msgs] }), signal: AbortSignal.timeout(45000) });
        const j = (await r.json()) as { choices?: { message?: { content?: string } }[]; error?: { message: string } };
        if (!r.ok) return { error: j.error?.message ?? `OpenAI error ${r.status}` };
        return { answer: j.choices?.[0]?.message?.content ?? "", source: "openai" };
      }
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(key)}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ systemInstruction: { parts: [{ text: sys }] }, contents: msgs.map((m) => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content }] })) }), signal: AbortSignal.timeout(45000) });
      const j = (await r.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[]; error?: { message: string } };
      if (!r.ok) return { error: j.error?.message ?? `Gemini error ${r.status}` };
      return { answer: j.candidates?.[0]?.content?.parts?.map((p) => p.text).join("") ?? "", source: "gemini" };
    } catch (e) {
      return { error: e instanceof Error ? e.message : "The AI provider did not answer." };
    }
  }
  // Rule-based answers from workspace data when no AI provider is connected.
  const t = q.toLowerCase();
  const m = f.m;
  let answer: string;
  if (/plan|week|priorit|what should|next|focus/.test(t)) answer = weeklyPlan(f).map((p, i) => `${i + 1}. ${p.title}. ${p.why}`).join("\n");
  else if (/rating|review|star/.test(t)) answer = m.totalReviews ? `You have ${m.totalReviews} recorded review(s) with an average rating of ${m.avgRating.toFixed(2)}. ${m.thisMonth} this month vs ${m.lastMonth} last month. ${f.unresponded} still need a reply.` : "No reviews are recorded yet. Add or import reviews in the Review Inbox, then send review requests to completed customers.";
  else if (/ai|chatgpt|gemini|perplexity|visib|mention/.test(t)) answer = f.a.measurements ? `MADVERT LABS was mentioned in ${f.a.rate}% of ${f.a.measurements} recorded AI answers. ${f.a.missing.length} measured prompt(s) never mention you; ${f.a.unmeasured.length} prompt(s) are not measured yet.` : "No AI measurements are recorded yet. Open the Prompt Tracker, ask a prompt in each assistant and record the answer.";
  else if (/listing|directory|citation|profile/.test(t)) answer = `${m.activeListings} of ${m.totalListings} listings are active and ${m.verificationRequired} need verification. Start with: ${f.unverifiedListings.map((l) => l.platform.name).join(", ") || "none"}.`;
  else if (/request|campaign|convert|funnel/.test(t)) answer = `${m.sent} request(s) sent; ${m.conversion}% reached a verified review. ${m.pending} are in progress and ${m.followUps} follow-up(s) are due.`;
  else answer = "Without an AI provider connected I can answer about reviews, requests, listings, AI visibility and your weekly plan. Connect OpenAI or Gemini in Integrations for open questions.";
  if (f.demo) answer += "\n\nNote: Demo Mode is on, so sample data is included.";
  return { answer, source: "rules" };
}
