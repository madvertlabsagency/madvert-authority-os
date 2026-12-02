"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { PlugZap } from "lucide-react";
import { disconnectIntegration, saveIntegration, testIntegration } from "@/app/actions/integrations";
import { Dialog, useConfirm, useToast } from "../client";

const STATUS: Record<string, { label: string; cls: string }> = {
  connected: { label: "Connected", cls: "bg-emerald/15 text-emerald" },
  configuration_required: { label: "Configuration required", cls: "bg-amber/15 text-amber" },
  error: { label: "Error", cls: "bg-red/15 text-red" },
  unsupported: { label: "Not yet supported", cls: "bg-white/10 text-muted" },
  not_connected: { label: "Not connected", cls: "bg-white/5 text-faint" },
};
const pretty = (s: string) => s.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()).replace("Api", "API").replace("Id", "ID").replace("Url", "URL").replace("Sid", "SID").replace("Json", "JSON");

export function IntegrationCard({ d, state, canManage }: { d: { key: string; name: string; group: string; desc: string; doc: string; fields: readonly string[]; secrets: readonly string[] }; state: { status: string; config: Record<string, string>; hasSecret: boolean; lastTestAt: string | null; lastError: string | null } | null; canManage: boolean }) {
  const router = useRouter();
  const toast = useToast();
  const { confirm, node } = useConfirm();
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const [config, setConfig] = useState<Record<string, string>>(state?.config ?? {});
  const [secrets, setSecrets] = useState<Record<string, string>>({});
  const st = STATUS[state?.status ?? "not_connected"] ?? STATUS.not_connected;
  const test = () => start(async () => { const r = await testIntegration(d.key); if (r.error) toast("error", r.error); else toast(r.ok ? "ok" : "error", r.message ?? ""); router.refresh(); });
  return (
    <div className="card flex flex-col p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-grad text-white"><PlugZap className="h-5 w-5" /></span><div><p className="font-semibold">{d.name}</p><p className="text-[0.72rem] text-faint">{d.group}</p></div></div>
        <span className={`rounded-full px-2.5 py-1 text-[0.7rem] font-semibold ${st.cls}`}>{st.label}</span>
      </div>
      <p className="mt-3 flex-1 text-[0.84rem] text-muted">{d.desc}</p>
      {state?.lastError ? <p className="mt-2 text-[0.76rem] text-amber">{state.lastError}</p> : null}
      {state?.lastTestAt ? <p className="mt-1 text-[0.72rem] text-faint">Last tested {new Date(state.lastTestAt).toLocaleString("en-GB")}</p> : null}
      {canManage ? (
        <div className="mt-4 flex flex-wrap gap-2">
          <button className="btn-secondary btn-sm" onClick={() => setOpen(true)}>{state ? "Configure" : "Set up"}</button>
          {state?.hasSecret ? <button className="btn-ghost btn-sm" disabled={pending} onClick={test}>{pending ? "Testing…" : "Test connection"}</button> : null}
          {state ? <button className="btn-ghost btn-sm text-red" disabled={pending} onClick={async () => { if (await confirm(`Disconnect ${d.name} and delete its stored credentials?`)) start(async () => { await disconnectIntegration(d.key); router.refresh(); }); }}>Disconnect</button> : null}
        </div>
      ) : null}
      <Dialog open={open} onClose={() => setOpen(false)} title={d.name} footer={<><button className="btn-ghost" onClick={() => setOpen(false)}>Cancel</button><button className="btn-primary" disabled={pending} onClick={() => start(async () => { const r = await saveIntegration(d.key, { config, secrets }); if (r.error) toast("error", r.error); else { toast("ok", "Saved. Now run Test connection."); setOpen(false); setSecrets({}); router.refresh(); } })}>Save securely</button></>}>
        <p className="mb-4 text-[0.82rem] text-muted">{d.doc}</p>
        <div className="space-y-3">
          {d.fields.map((f) => <label key={f} className="block"><span className="label">{pretty(f)}</span><input className="input" value={config[f] ?? ""} onChange={(e) => setConfig({ ...config, [f]: e.target.value })} /></label>)}
          {d.secrets.map((s) => <label key={s} className="block"><span className="label">{pretty(s)}</span><input className="input font-mono" type="password" autoComplete="off" value={secrets[s] ?? ""} placeholder={state?.hasSecret ? "Stored. Leave blank to keep." : ""} onChange={(e) => setSecrets({ ...secrets, [s]: e.target.value })} /></label>)}
        </div>
        <p className="mt-4 text-[0.74rem] text-faint">Credentials are encrypted on the server (AES-256-GCM) and never sent back to the browser.</p>
      </Dialog>
      {node}
    </div>
  );
}
