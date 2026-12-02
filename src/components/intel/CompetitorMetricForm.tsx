"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { addCompetitorMetric } from "@/app/actions/ai";
import { useToast } from "../client";

const METRICS = [["reviews", "Public reviews"], ["avg_rating", "Average rating"], ["listings", "Active listings"], ["mentions", "Brand mentions"], ["ai_mentions", "AI mentions"], ["referring_domains", "Referring domains"], ["case_studies", "Case studies"]];

export function CompetitorMetricForm({ id }: { id: string }) {
  const router = useRouter();
  const toast = useToast();
  const [pending, start] = useTransition();
  const [v, setV] = useState({ metric: "reviews", value: "", source: "" });
  return (
    <div className="card grid gap-3 p-5 sm:grid-cols-[1fr_120px_1.4fr_auto] sm:items-end">
      <label className="block"><span className="label">Metric</span><select className="input" value={v.metric} onChange={(e) => setV({ ...v, metric: e.target.value })}>{METRICS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
      <label className="block"><span className="label">Value</span><input className="input" type="number" step="0.1" value={v.value} onChange={(e) => setV({ ...v, value: e.target.value })} /></label>
      <label className="block"><span className="label">Source (where and when you checked)</span><input className="input" value={v.source} placeholder="Clutch profile, checked 2 Dec 2026" onChange={(e) => setV({ ...v, source: e.target.value })} /></label>
      <button className="btn-primary" disabled={pending || !v.value} onClick={() => start(async () => { const r = await addCompetitorMetric(id, v); if (r.error) toast("error", r.error); else { toast("ok", "Recorded"); setV({ ...v, value: "", source: "" }); router.refresh(); } })}>Record</button>
    </div>
  );
}
