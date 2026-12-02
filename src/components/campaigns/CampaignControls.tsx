"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Copy, MessageCircle, Pause, Play, Rocket, Square } from "lucide-react";
import { duplicateCampaign, launchCampaign, setCampaignStatus } from "@/app/actions/campaigns";
import { Dialog, useToast } from "../client";

export function CampaignControls({ id, status, canApprove, testMode }: { id: string; status: string; canApprove: boolean; testMode: boolean }) {
  const router = useRouter();
  const toast = useToast();
  const [pending, start] = useTransition();
  const [preview, setPreview] = useState<string | null>(null);
  const [result, setResult] = useState<{ sent?: number; skipped?: { name: string; reason: string }[]; manual?: { name: string; waUrl: string }[] } | null>(null);
  const run = (fn: () => Promise<{ ok?: boolean; error?: string; id?: string }>, ok: string, after?: (r: { id?: string }) => void) =>
    start(async () => {
      const r = await fn();
      if (r.error) toast("error", r.error);
      else {
        toast("ok", ok);
        after?.(r);
        router.refresh();
      }
    });
  return (
    <div className="flex flex-wrap gap-2">
      <button className="btn-secondary" disabled={pending} onClick={() => start(async () => { const r = await launchCampaign(id, { testTo: "preview" }); if (r.error) toast("error", r.error); else setPreview(r.preview ?? ""); })}>Preview message</button>
      <button className="btn-secondary" disabled={pending} onClick={() => run(() => duplicateCampaign(id), "Duplicated", (r) => r.id && router.push(`/campaigns/${r.id}`))}><Copy className="h-4 w-4" /> Duplicate</button>
      {canApprove && ["draft", "scheduled"].includes(status) ? (
        <button className="btn-primary" disabled={pending} onClick={() => start(async () => { const r = await launchCampaign(id); if (r.error) toast("error", r.error); else { setResult(r); router.refresh(); } })}><Rocket className="h-4 w-4" /> Approve and launch{testMode ? " (test mode)" : ""}</button>
      ) : null}
      {canApprove && status === "active" ? <button className="btn-secondary" disabled={pending} onClick={() => run(() => setCampaignStatus(id, "paused"), "Paused")}><Pause className="h-4 w-4" /> Pause</button> : null}
      {canApprove && status === "paused" ? <button className="btn-secondary" disabled={pending} onClick={() => run(() => setCampaignStatus(id, "active"), "Resumed")}><Play className="h-4 w-4" /> Resume</button> : null}
      {canApprove && ["active", "paused"].includes(status) ? <button className="btn-ghost" disabled={pending} onClick={() => run(() => setCampaignStatus(id, "completed"), "Completed")}><Square className="h-4 w-4" /> Complete</button> : null}

      <Dialog open={preview !== null} onClose={() => setPreview(null)} title="Message preview (first customer)">
        <pre className="text-[0.85rem] whitespace-pre-wrap">{preview}</pre>
      </Dialog>
      <Dialog open={!!result} onClose={() => setResult(null)} title="Campaign launched" wide>
        <p className="mb-3 text-[0.9rem]">{result?.sent} message(s) sent or prepared. {result?.skipped?.length ? `${result.skipped.length} skipped.` : ""}</p>
        {result?.manual?.length ? (
          <>
            <p className="mb-2 text-[0.84rem] text-muted">WhatsApp is sent by hand: open each chat and press send.</p>
            <ul className="mb-4 max-h-72 space-y-1.5 overflow-y-auto">
              {result.manual.map((m) => (
                <li key={m.waUrl} className="flex items-center justify-between rounded-lg bg-elev px-3 py-2 text-[0.85rem]">{m.name}<a href={m.waUrl} target="_blank" rel="noopener noreferrer" className="btn-secondary btn-sm"><MessageCircle className="h-3.5 w-3.5" /> Open chat</a></li>
              ))}
            </ul>
          </>
        ) : null}
        {result?.skipped?.length ? (
          <ul className="max-h-48 space-y-1 overflow-y-auto text-[0.8rem] text-amber">
            {result.skipped.map((s, i) => <li key={i}>{s.name}: {s.reason}</li>)}
          </ul>
        ) : null}
      </Dialog>
    </div>
  );
}
