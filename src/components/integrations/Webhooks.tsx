"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { createWebhook, deleteWebhook, testWebhook } from "@/app/actions/integrations";
import { CopyButton, useToast } from "../client";

export function Webhooks({ hooks, events, canManage }: { hooks: { id: string; name: string; url: string; events: string[]; lastStatus: number | null }[]; events: readonly string[]; canManage: boolean }) {
  const router = useRouter();
  const toast = useToast();
  const [pending, start] = useTransition();
  const [v, setV] = useState({ name: "", url: "", events: [] as string[] });
  const [secret, setSecret] = useState("");
  return (
    <div className="space-y-4">
      <ul className="divide-y divide-line text-[0.85rem]">
        {hooks.map((h) => (
          <li key={h.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
            <div className="min-w-0"><p className="font-semibold">{h.name}</p><p className="truncate font-mono text-[0.75rem] text-muted">{h.url}</p><p className="text-[0.72rem] text-faint">{h.events.join(", ")} · last response {h.lastStatus ?? "none yet"}</p></div>
            {canManage ? <div className="flex gap-2"><button className="btn-ghost btn-sm" disabled={pending} onClick={() => start(async () => { const r = await testWebhook(h.id); toast(r.ok ? "ok" : "error", r.error ?? r.message ?? ""); router.refresh(); })}>Send test</button><button className="btn-ghost btn-sm text-red" disabled={pending} onClick={() => start(async () => { await deleteWebhook(h.id); router.refresh(); })}>Delete</button></div> : null}
          </li>
        ))}
        {!hooks.length ? <li className="py-3 text-muted">No outgoing webhooks.</li> : null}
      </ul>
      {secret ? <div className="rounded-xl border border-amber/40 bg-amber/10 p-3 text-[0.82rem]">Signing secret (shown once): <code className="font-mono break-all">{secret}</code> <CopyButton text={secret} /></div> : null}
      {canManage ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <input className="input" placeholder="Name" value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} />
          <input className="input" placeholder="https://hooks.example.com/…" value={v.url} onChange={(e) => setV({ ...v, url: e.target.value })} />
          <div className="flex flex-wrap gap-2 sm:col-span-2">{events.map((e) => <label key={e} className="chip cursor-pointer"><input type="checkbox" className="mr-1.5 accent-[#00b4ff]" checked={v.events.includes(e)} onChange={(x) => setV({ ...v, events: x.target.checked ? [...v.events, e] : v.events.filter((y) => y !== e) })} />{e}</label>)}</div>
          <div className="sm:col-span-2"><button className="btn-primary" disabled={pending} onClick={() => start(async () => { const r = await createWebhook(v); if (r.error) toast("error", r.error); else { setSecret(r.secret ?? ""); setV({ name: "", url: "", events: [] }); router.refresh(); } })}>Add webhook</button></div>
        </div>
      ) : null}
    </div>
  );
}
