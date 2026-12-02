"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { generateReport } from "@/app/actions/reports";
import { useToast } from "../client";

export function ReportGenerator({ types }: { types: { key: string; name: string }[] }) {
  const router = useRouter();
  const toast = useToast();
  const [pending, start] = useTransition();
  const iso = (x: Date) => x.toISOString().slice(0, 10);
  const today = new Date();
  const [v, setV] = useState({ type: "monthly", from: iso(new Date(today.getTime() - 30 * 86400000)), to: iso(today) });
  const preset = (days: number) => setV({ ...v, from: iso(new Date(Date.now() - days * 86400000)), to: iso(new Date()) });
  return (
    <div className="card grid gap-3 p-5 md:grid-cols-[1.3fr_1fr_1fr_auto] md:items-end">
      <label className="block"><span className="label">Report</span><select className="input" value={v.type} onChange={(e) => setV({ ...v, type: e.target.value })}>{types.map((t) => <option key={t.key} value={t.key}>{t.name}</option>)}</select></label>
      <label className="block"><span className="label">From</span><input type="date" className="input" value={v.from} onChange={(e) => setV({ ...v, from: e.target.value })} /></label>
      <label className="block"><span className="label">To</span><input type="date" className="input" value={v.to} onChange={(e) => setV({ ...v, to: e.target.value })} /></label>
      <button className="btn-primary" disabled={pending} onClick={() => start(async () => { const r = await generateReport(v); if (r.error) toast("error", r.error); else router.push(`/reports/${r.id}`); })}>{pending ? "Generating…" : "Generate"}</button>
      <div className="flex flex-wrap gap-2 md:col-span-4">{[["Last 7 days", 7], ["Last 30 days", 30], ["Last 90 days", 90], ["Last 12 months", 365]].map(([l, d]) => <button key={l} className="chip" onClick={() => preset(Number(d))}>{l}</button>)}</div>
    </div>
  );
}
