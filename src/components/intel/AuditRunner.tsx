"use client";

import { useState, useTransition } from "react";
import { CheckCircle2, CircleAlert, XCircle } from "lucide-react";
import { runAudit, type AuditResult } from "@/app/actions/audit";

export function AuditRunner({ initial }: { initial: string }) {
  const [url, setUrl] = useState(initial);
  const [res, setRes] = useState<AuditResult | null>(null);
  const [pending, start] = useTransition();
  return (
    <div className="space-y-5">
      <form className="card flex flex-col gap-3 p-5 sm:flex-row" onSubmit={(e) => { e.preventDefault(); start(async () => setRes(await runAudit(url))); }}>
        <input className="input flex-1" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://madvertlabs.com" aria-label="URL to audit" />
        <button className="btn-primary" disabled={pending || !url}>{pending ? "Auditing…" : "Run audit"}</button>
      </form>
      {res?.error ? <p className="text-red">{res.error}</p> : null}
      {res?.checks ? (
        <div className="card p-5">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
            <div><p className="eyebrow">On-page score</p><p className="num text-[2.2rem] font-extrabold text-grad">{res.score}</p></div>
            <p className="font-mono text-[0.78rem] text-muted">{res.url} · HTTP {res.status}</p>
          </div>
          <ul className="divide-y divide-line">
            {res.checks.map((c) => (
              <li key={c.key} className="flex gap-3 py-3">
                {c.status === "pass" ? <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald" /> : c.status === "warn" ? <CircleAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber" /> : <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-red" />}
                <div className="min-w-0"><p className="font-semibold">{c.label}</p><p className="text-[0.82rem] break-words text-muted">{c.detail}</p>{c.status !== "pass" && c.fix ? <p className="mt-1 text-[0.8rem] text-blue">{c.fix}</p> : null}</div>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-[0.74rem] text-faint">Checks one page as fetched by this server. It does not measure rankings, Core Web Vitals or how AI assistants treat the site.</p>
        </div>
      ) : null}
    </div>
  );
}
