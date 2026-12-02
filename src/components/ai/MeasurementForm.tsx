"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Bot } from "lucide-react";
import { addMeasurement, runApiCheck, type MeasurementInput } from "@/app/actions/ai";
import { AI_PLATFORMS } from "@/lib/defaults";
import { useToast } from "../client";

export function MeasurementForm({ promptId, apis }: { promptId: string; apis: ("openai" | "perplexity" | "gemini")[] }) {
  const router = useRouter();
  const toast = useToast();
  const [pending, start] = useTransition();
  const empty: MeasurementInput = { platform: "chatgpt", method: "manual_consumer_ui", model: "", response: "", brandMentioned: false, mentionPosition: "", competitorsMentioned: "", mentionContext: "", sentiment: "", location: "Pakistan", citations: "", measuredAt: "" };
  const [v, setV] = useState<MeasurementInput>(empty);
  const done = (r: { error?: string }, ok: string) => {
    if (r.error) toast("error", r.error);
    else {
      toast("ok", ok);
      setV(empty);
      router.refresh();
    }
  };
  return (
    <div className="space-y-4">
      {apis.length ? (
        <div className="card flex flex-wrap items-center gap-2 p-4">
          <Bot className="h-4 w-4 text-cyan" /><span className="text-[0.84rem]">Run through a model API:</span>
          {apis.map((a) => <button key={a} className="btn-secondary btn-sm" disabled={pending} onClick={() => start(async () => done(await runApiCheck(promptId, a), "API measurement recorded"))}>{a}</button>)}
          <span className="w-full text-[0.74rem] text-faint">API answers are labelled &ldquo;API model&rdquo; and are not the same as consumer AI search results.</span>
        </div>
      ) : null}
      <div className="card grid gap-3 p-5 sm:grid-cols-2">
        <h3 className="h-display text-[0.98rem] sm:col-span-2">Record a measurement</h3>
        <label className="block"><span className="label">Platform</span><select className="input" value={v.platform} onChange={(e) => setV({ ...v, platform: e.target.value as "chatgpt" })}>{AI_PLATFORMS.map((p) => <option key={p.key} value={p.key}>{p.label}</option>)}</select></label>
        <label className="block"><span className="label">Method</span><select className="input" value={v.method} onChange={(e) => setV({ ...v, method: e.target.value as "api_model" })}><option value="manual_consumer_ui">Manual check in the consumer app</option><option value="api_model">API model response</option><option value="import">Imported from a tool</option></select></label>
        <label className="flex items-center gap-2 text-[0.88rem]"><input type="checkbox" className="h-4 w-4 accent-[#00b4ff]" checked={!!v.brandMentioned} onChange={(e) => setV({ ...v, brandMentioned: e.target.checked })} /> MADVERT LABS was mentioned</label>
        <label className="block"><span className="label">Position (if listed)</span><input className="input" type="number" value={String(v.mentionPosition)} onChange={(e) => setV({ ...v, mentionPosition: e.target.value as "" })} /></label>
        <label className="block"><span className="label">Competitors mentioned (comma separated)</span><input className="input" value={v.competitorsMentioned} onChange={(e) => setV({ ...v, competitorsMentioned: e.target.value })} /></label>
        <label className="block"><span className="label">Sentiment</span><select className="input" value={v.sentiment} onChange={(e) => setV({ ...v, sentiment: e.target.value as "" })}><option value="">-</option><option value="positive">Positive</option><option value="neutral">Neutral</option><option value="negative">Negative</option></select></label>
        <label className="block"><span className="label">Model / version</span><input className="input" value={v.model} onChange={(e) => setV({ ...v, model: e.target.value })} /></label>
        <label className="block"><span className="label">Location / market</span><input className="input" value={v.location} onChange={(e) => setV({ ...v, location: e.target.value })} /></label>
        <label className="block sm:col-span-2"><span className="label">Response (paste)</span><textarea className="input min-h-[110px]" value={v.response} onChange={(e) => setV({ ...v, response: e.target.value })} /></label>
        <label className="block sm:col-span-2"><span className="label">Cited sources (URLs, one per line)</span><textarea className="input min-h-[70px]" value={v.citations} onChange={(e) => setV({ ...v, citations: e.target.value })} /></label>
        <div className="flex justify-end sm:col-span-2"><button className="btn-primary" disabled={pending} onClick={() => start(async () => done(await addMeasurement(promptId, v), "Measurement saved"))}>Save measurement</button></div>
      </div>
    </div>
  );
}
