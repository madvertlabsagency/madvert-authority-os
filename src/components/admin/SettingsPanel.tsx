"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { clearDemoData, reloadDemoData, saveSetting, setDemoMode, setTestMode, updateWorkspace } from "@/app/actions/workspace";
import { useConfirm, useToast } from "../client";

type WS = { name: string; brandColor: string; accentColor: string; timezone: string; logoUrl: string; demoMode: boolean; testMode: boolean };
type S = { retention_days: number; token_days: number; max_follow_ups: number; frequency_days: number; notification_prefs: Record<string, boolean> };
const NOTIFY = [["new_review", "New review"], ["negative_feedback", "Negative private feedback"], ["testimonial", "New testimonial"], ["campaign", "Campaign finished"], ["listing", "Listing needs attention"], ["ai_measurement", "AI check finished"]];

export function SettingsPanel({ ws, settings, canManage, canDemo }: { ws: WS; settings: S; canManage: boolean; canDemo: boolean }) {
  const router = useRouter();
  const toast = useToast();
  const { confirm, node } = useConfirm();
  const [pending, start] = useTransition();
  const [w, setW] = useState(ws);
  const [s, setS] = useState(settings);
  const run = (fn: () => Promise<unknown>, ok: string) => start(async () => { const r = (await fn()) as { error?: string } | undefined; if (r?.error) toast("error", r.error); else { toast("ok", ok); router.refresh(); } });
  const num = (k: "retention_days" | "token_days" | "max_follow_ups" | "frequency_days", label: string, hint: string) => (
    <label className="block"><span className="label">{label}</span><input type="number" min={0} className="input" disabled={!canManage} value={s[k]} onChange={(e) => setS({ ...s, [k]: Number(e.target.value) })} /><span className="mt-1 block text-[0.72rem] text-faint">{hint}</span></label>
  );
  return (
    <div className="space-y-6">
      <section className="card grid gap-4 p-5 sm:grid-cols-2">
        <h2 className="h-display text-[1rem] sm:col-span-2">Workspace</h2>
        <label className="block"><span className="label">Name</span><input className="input" disabled={!canManage} value={w.name} onChange={(e) => setW({ ...w, name: e.target.value })} /></label>
        <label className="block"><span className="label">Timezone</span><input className="input" disabled={!canManage} value={w.timezone} onChange={(e) => setW({ ...w, timezone: e.target.value })} /></label>
        <label className="block"><span className="label">Logo URL</span><input className="input" disabled={!canManage} value={w.logoUrl} onChange={(e) => setW({ ...w, logoUrl: e.target.value })} /></label>
        <div className="grid grid-cols-2 gap-3"><label className="block"><span className="label">Brand colour</span><input type="color" className="input !h-10 !p-1" disabled={!canManage} value={w.brandColor} onChange={(e) => setW({ ...w, brandColor: e.target.value })} /></label><label className="block"><span className="label">Accent colour</span><input type="color" className="input !h-10 !p-1" disabled={!canManage} value={w.accentColor} onChange={(e) => setW({ ...w, accentColor: e.target.value })} /></label></div>
        {canManage ? <div className="sm:col-span-2"><button className="btn-primary" disabled={pending} onClick={() => run(() => updateWorkspace(w), "Workspace saved")}>Save workspace</button></div> : null}
      </section>

      <section className="card space-y-4 p-5">
        <h2 className="h-display text-[1rem]">Safety switches</h2>
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line p-4">
          <div><p className="font-semibold">Test Mode {w.testMode ? "(on)" : "(off)"}</p><p className="text-[0.8rem] text-muted">While on, email and SMS are logged as test messages and never delivered. Turn off only after integrations are verified and an administrator approves live sending.</p></div>
          {canManage ? <button className={w.testMode ? "btn-danger" : "btn-secondary"} disabled={pending} onClick={async () => { if (!w.testMode || (await confirm("Turn Test Mode off? Approved campaigns and automations will send real messages to customers."))) { setW({ ...w, testMode: !w.testMode }); run(() => setTestMode(!w.testMode), w.testMode ? "Live sending enabled" : "Test Mode on"); } }}>{w.testMode ? "Enable live sending" : "Turn Test Mode on"}</button> : null}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line p-4">
          <div><p className="font-semibold">Demo Mode {w.demoMode ? "(on)" : "(off)"}</p><p className="text-[0.8rem] text-muted">Shows clearly labelled sample data so you can explore. Sample data is never counted when Demo Mode is off.</p></div>
          {canDemo ? <div className="flex flex-wrap gap-2"><button className="btn-secondary" disabled={pending} onClick={() => { setW({ ...w, demoMode: !w.demoMode }); run(() => setDemoMode(!w.demoMode), "Demo Mode updated"); }}>{w.demoMode ? "Hide sample data" : "Show sample data"}</button>{canManage ? <><button className="btn-ghost" disabled={pending} onClick={() => run(reloadDemoData, "Sample data reloaded")}>Reload sample data</button><button className="btn-danger" disabled={pending} onClick={async () => { if (await confirm("Permanently delete all sample (demo) records from this workspace? Real records are not touched.")) run(clearDemoData, "Sample data deleted"); }}>Delete sample data</button></> : null}</div> : null}
        </div>
      </section>

      <section className="card grid gap-4 p-5 sm:grid-cols-2 xl:grid-cols-4">
        <h2 className="h-display text-[1rem] sm:col-span-2 xl:col-span-4">Review requests and privacy</h2>
        {num("token_days", "Personal link lifetime (days)", "Review links expire after this.")}
        {num("frequency_days", "Minimum days between requests", "Per customer, across all channels.")}
        {num("max_follow_ups", "Maximum follow-ups", "Per request. Never more than 5.")}
        {num("retention_days", "Delete closed message logs after (days)", "0 keeps them. Consent records are always kept.")}
        {canManage ? <div className="sm:col-span-2 xl:col-span-4"><button className="btn-primary" disabled={pending} onClick={() => run(async () => { for (const k of ["token_days", "frequency_days", "max_follow_ups", "retention_days"] as const) { const r = await saveSetting(k, Math.max(0, Math.min(k === "max_follow_ups" ? 5 : 3650, s[k]))); if (r.error) return r; } return {}; }, "Settings saved")}>Save</button></div> : null}
      </section>

      <section className="card p-5">
        <h2 className="h-display mb-3 text-[1rem]">In-app notifications</h2>
        <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
          {NOTIFY.map(([k, l]) => <label key={k} className="flex items-center justify-between rounded-lg border border-line px-3 py-2 text-[0.85rem]">{l}<input type="checkbox" className="h-4 w-4 accent-[#00b4ff]" disabled={!canManage} checked={s.notification_prefs[k] !== false} onChange={(e) => setS({ ...s, notification_prefs: { ...s.notification_prefs, [k]: e.target.checked } })} /></label>)}
        </div>
        {canManage ? <button className="btn-secondary mt-4" disabled={pending} onClick={() => run(() => saveSetting("notification_prefs", s.notification_prefs), "Preferences saved")}>Save preferences</button> : null}
      </section>
      {node}
    </div>
  );
}
