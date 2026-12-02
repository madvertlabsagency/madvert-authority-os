"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { Check, ChevronLeft, ChevronRight } from "lucide-react";
import { createCampaign } from "@/app/actions/campaigns";
import { listContactsForPicker } from "@/app/actions/requests";
import { platformLabel } from "@/lib/platforms";
import { useToast } from "../client";

type Opt = { id: string; name: string };
const STEPS = ["Basics", "Customers", "Message", "Schedule", "Review"];

export function CampaignWizard({ pages, templates, segments, destinations }: { pages: Opt[]; templates: (Opt & { channel: string; body: string })[]; segments: Opt[]; destinations: string[] }) {
  const router = useRouter();
  const toast = useToast();
  const [pending, start] = useTransition();
  const [step, setStep] = useState(0);
  const [v, setV] = useState({ name: "", objective: "Collect honest reviews from recently completed projects", channel: "whatsapp" as "whatsapp" | "email" | "sms", pageId: pages[0]?.id ?? "", templateId: "", destinations: destinations.slice(0, 2), sendAt: "", followUps: [3, 7], maxFollowUps: 2, segmentId: "" });
  const [selected, setSelected] = useState<Map<string, string>>(new Map());
  const [q, setQ] = useState("");
  const [opts, setOpts] = useState<Awaited<ReturnType<typeof listContactsForPicker>>>([]);
  useEffect(() => {
    const t = setTimeout(() => listContactsForPicker(q).then(setOpts), 200);
    return () => clearTimeout(t);
  }, [q]);
  const tpls = templates.filter((t) => t.channel === v.channel);
  useEffect(() => {
    if (!tpls.some((t) => t.id === v.templateId)) setV((s) => ({ ...s, templateId: tpls[0]?.id ?? "" }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [v.channel]);
  const canNext = [v.name.trim().length >= 2, selected.size > 0 || !!v.segmentId, !!v.templateId && !!v.pageId, true, true][step];
  const submit = () =>
    start(async () => {
      const r = await createCampaign({ ...v, followUps: v.followUps.slice(0, v.maxFollowUps), contactIds: [...selected.keys()], segmentId: v.segmentId || undefined });
      if (r.error) toast("error", r.error);
      else {
        toast("ok", "Campaign created as a draft. Review and approve it to launch.");
        router.push(`/campaigns/${r.id}`);
      }
    });

  return (
    <div className="card overflow-hidden">
      <ol className="flex overflow-x-auto border-b border-line">
        {STEPS.map((s, i) => (
          <li key={s} className={`flex flex-1 items-center gap-2 px-4 py-3 text-[0.82rem] whitespace-nowrap ${i === step ? "text-fg" : "text-faint"}`}>
            <span className={`grid h-6 w-6 place-items-center rounded-full text-[0.72rem] font-bold ${i < step ? "bg-emerald text-[#04101f]" : i === step ? "bg-grad text-[#04101f]" : "bg-elev"}`}>{i < step ? <Check className="h-3.5 w-3.5" /> : i + 1}</span>
            {s}
          </li>
        ))}
      </ol>
      <div className="min-h-[340px] p-5">
        {step === 0 ? (
          <div className="grid max-w-2xl gap-4">
            <label className="block"><span className="label">Campaign name</span><input className="input" value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} placeholder="e.g. December completed projects" /></label>
            <label className="block"><span className="label">Objective</span><input className="input" value={v.objective} onChange={(e) => setV({ ...v, objective: e.target.value })} /></label>
          </div>
        ) : step === 1 ? (
          <div className="grid gap-5 lg:grid-cols-2">
            <div>
              <span className="label">Pick customers</span>
              <input className="input mb-2" placeholder="Search" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search customers" />
              <ul className="max-h-72 overflow-y-auto rounded-xl border border-line">
                {opts.map((o) => {
                  const on = selected.has(o.id);
                  return (
                    <li key={o.id}>
                      <label className={`flex cursor-pointer items-center gap-3 px-3 py-2 text-[0.85rem] ${o.optedOut ? "opacity-50" : "hover:bg-elev"}`}>
                        <input type="checkbox" className="accent-[#00b4ff]" disabled={o.optedOut} checked={on} onChange={(e) => { const n = new Map(selected); if (e.target.checked) n.set(o.id, `${o.firstName} ${o.lastName ?? ""}`); else n.delete(o.id); setSelected(n); }} />
                        <span className="flex-1">{o.firstName} {o.lastName} {o.isDemo ? <span className="text-[0.7rem] text-[#a593ff]">demo</span> : null}</span>
                        <span className="text-[0.72rem] text-faint">{o.optedOut ? "opted out" : o.reviewStatus.replace(/_/g, " ")}</span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            </div>
            <div className="space-y-4">
              <label className="block"><span className="label">Or add a segment</span><select className="input" value={v.segmentId} onChange={(e) => setV({ ...v, segmentId: e.target.value })}><option value="">No segment</option>{segments.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
              <div className="rounded-xl border border-line p-3">
                <p className="text-[0.82rem] font-semibold">{selected.size} selected</p>
                <p className="mt-1 text-[0.78rem] text-muted">{[...selected.values()].slice(0, 12).join(", ")}{selected.size > 12 ? "…" : ""}</p>
              </div>
              <p className="text-[0.76rem] text-faint">Customers who opted out, declined, or already completed a review request are skipped automatically at launch.</p>
            </div>
          </div>
        ) : step === 2 ? (
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="space-y-4">
              <label className="block"><span className="label">Channel</span><select className="input" value={v.channel} onChange={(e) => setV({ ...v, channel: e.target.value as "whatsapp" })}><option value="whatsapp">WhatsApp (click-to-chat)</option><option value="email">Email</option><option value="sms">SMS</option></select></label>
              <label className="block"><span className="label">Message template</span><select className="input" value={v.templateId} onChange={(e) => setV({ ...v, templateId: e.target.value })}>{tpls.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></label>
              <label className="block"><span className="label">Review page</span><select className="input" value={v.pageId} onChange={(e) => setV({ ...v, pageId: e.target.value })}>{pages.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
              <fieldset><legend className="label">Preferred destinations (for reporting)</legend><div className="flex flex-wrap gap-2">{destinations.map((d) => (
                <label key={d} className="chip cursor-pointer border-line-strong bg-elev px-2.5 py-1 text-muted"><input type="checkbox" className="accent-[#00b4ff]" checked={v.destinations.includes(d)} onChange={(e) => setV({ ...v, destinations: e.target.checked ? [...v.destinations, d] : v.destinations.filter((x) => x !== d) })} /> {platformLabel(d)}</label>
              ))}</div></fieldset>
            </div>
            <div><span className="label">Template preview</span><pre className="min-h-[220px] rounded-xl border border-line bg-bg-2 p-4 text-[0.82rem] whitespace-pre-wrap text-muted">{tpls.find((t) => t.id === v.templateId)?.body ?? "No template for this channel yet. Add one in Message Templates."}</pre></div>
          </div>
        ) : step === 3 ? (
          <div className="grid max-w-2xl gap-4">
            <label className="block"><span className="label">Send at (leave empty to send when approved)</span><input type="datetime-local" className="input" value={v.sendAt} onChange={(e) => setV({ ...v, sendAt: e.target.value })} /></label>
            <label className="block"><span className="label">Polite reminders</span><select className="input" value={v.maxFollowUps} onChange={(e) => setV({ ...v, maxFollowUps: Number(e.target.value) })}><option value={0}>No reminders</option><option value={1}>1 reminder</option><option value={2}>2 reminders</option></select></label>
            {v.maxFollowUps > 0 ? (
              <div className="grid grid-cols-2 gap-3">
                {v.followUps.slice(0, v.maxFollowUps).map((d, i) => (
                  <label key={i} className="block"><span className="label">Reminder {i + 1}: days after first message</span><input type="number" min={1} max={60} className="input" value={d} onChange={(e) => setV({ ...v, followUps: v.followUps.map((x, j) => (j === i ? Number(e.target.value) : x)) })} /></label>
                ))}
              </div>
            ) : null}
            <p className="text-[0.78rem] text-muted">Reminders stop as soon as the customer gives feedback, completes the request, declines or opts out.</p>
          </div>
        ) : (
          <dl className="grid max-w-2xl gap-3 text-[0.88rem]">
            {[["Name", v.name], ["Objective", v.objective], ["Customers", `${selected.size}${v.segmentId ? " + segment" : ""}`], ["Channel", v.channel], ["Template", tpls.find((t) => t.id === v.templateId)?.name], ["Review page", pages.find((p) => p.id === v.pageId)?.name], ["Send", v.sendAt ? new Date(v.sendAt).toLocaleString("en-GB") : "When approved"], ["Reminders", v.maxFollowUps ? v.followUps.slice(0, v.maxFollowUps).map((d) => `day ${d}`).join(", ") : "None"]].map(([k, val]) => (
              <div key={k} className="flex justify-between gap-4 border-b border-line pb-2"><dt className="text-muted">{k}</dt><dd className="text-right font-semibold">{val}</dd></div>
            ))}
            <p className="text-[0.78rem] text-muted">The campaign is saved as a draft. A manager or owner approves and launches it. Nothing is sent before approval.</p>
          </dl>
        )}
      </div>
      <div className="flex justify-between border-t border-line px-5 py-3">
        <button className="btn-ghost" disabled={step === 0} onClick={() => setStep(step - 1)}><ChevronLeft className="h-4 w-4" /> Back</button>
        {step < STEPS.length - 1 ? <button className="btn-primary" disabled={!canNext} onClick={() => setStep(step + 1)}>Next <ChevronRight className="h-4 w-4" /></button> : <button className="btn-primary" disabled={pending} onClick={submit}>{pending ? "Saving…" : "Save campaign"}</button>}
      </div>
    </div>
  );
}
