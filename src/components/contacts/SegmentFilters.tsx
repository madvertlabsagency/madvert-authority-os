"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { saveSegmentFilters } from "@/app/actions/comms";
import { PIPELINE_STAGES } from "@/lib/defaults";
import { useToast } from "../client";

type F = { status?: string; reviewStatus?: string; channel?: string; tags?: string[] };

export function SegmentFilters({ id, initial, canWrite }: { id: string; initial: F; canWrite: boolean }) {
  const router = useRouter();
  const toast = useToast();
  const [pending, start] = useTransition();
  const [f, setF] = useState<F>(initial);
  const [tags, setTags] = useState((initial.tags ?? []).join(", "));
  return (
    <div className="card grid gap-3 p-5 sm:grid-cols-2 xl:grid-cols-5 xl:items-end">
      <label className="block"><span className="label">Customer status</span><select className="input" disabled={!canWrite} value={f.status ?? ""} onChange={(e) => setF({ ...f, status: e.target.value })}><option value="">Any</option>{["lead", "active", "completed", "churned"].map((s) => <option key={s} value={s}>{s}</option>)}</select></label>
      <label className="block"><span className="label">Review status</span><select className="input" disabled={!canWrite} value={f.reviewStatus ?? ""} onChange={(e) => setF({ ...f, reviewStatus: e.target.value })}><option value="">Any</option>{PIPELINE_STAGES.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}</select></label>
      <label className="block"><span className="label">Preferred channel</span><select className="input" disabled={!canWrite} value={f.channel ?? ""} onChange={(e) => setF({ ...f, channel: e.target.value })}><option value="">Any</option><option value="whatsapp">WhatsApp</option><option value="email">Email</option><option value="sms">SMS</option></select></label>
      <label className="block"><span className="label">Has any tag</span><input className="input" disabled={!canWrite} value={tags} onChange={(e) => setTags(e.target.value)} placeholder="patches, usa" /></label>
      {canWrite ? <button className="btn-primary" disabled={pending} onClick={() => start(async () => { const r = await saveSegmentFilters(id, { ...f, tags: tags.split(",").map((t) => t.trim()).filter(Boolean) }); if (r.error) toast("error", r.error); else { toast("ok", "Segment updated"); router.refresh(); } })}>Save filters</button> : null}
    </div>
  );
}
