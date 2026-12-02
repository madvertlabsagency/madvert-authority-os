"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { ArrowDown, ArrowUp, Clock, FlaskConical, GitBranch, Mail, MessageCircle, Plus, RotateCw, Smartphone, Square, Tag, Trash2, Zap } from "lucide-react";
import { deleteAutomation, retryRun, saveAutomation, testRun, type AutomationInput } from "@/app/actions/automations";
import { listContactsForPicker } from "@/app/actions/requests";
import { PIPELINE_STAGES } from "@/lib/defaults";
import { useConfirm, useToast } from "../client";

const TRIGGERS: [string, string][] = [["contact_created", "New customer added"], ["project_completed", "Project completed"], ["contact_tagged", "Customer tagged"], ["request_sent", "Review request sent"], ["link_clicked", "Review link clicked"], ["feedback_submitted", "Feedback submitted"], ["review_verified", "Review verified"], ["testimonial_submitted", "Testimonial submitted"], ["follow_up_due", "Follow-up due"], ["opted_out", "Customer opted out"]];
const STEP_INFO: Record<string, { label: string; icon: React.ReactNode }> = {
  send_whatsapp: { label: "Send WhatsApp", icon: <MessageCircle className="h-4 w-4" /> },
  send_email: { label: "Send email", icon: <Mail className="h-4 w-4" /> },
  send_sms: { label: "Send SMS", icon: <Smartphone className="h-4 w-4" /> },
  wait: { label: "Wait", icon: <Clock className="h-4 w-4" /> },
  condition: { label: "Condition", icon: <GitBranch className="h-4 w-4" /> },
  update_status: { label: "Update status", icon: <Zap className="h-4 w-4" /> },
  add_tag: { label: "Add tag", icon: <Tag className="h-4 w-4" /> },
  create_task: { label: "Create task", icon: <Zap className="h-4 w-4" /> },
  assign: { label: "Assign team member", icon: <Zap className="h-4 w-4" /> },
  notify: { label: "Internal notification", icon: <Zap className="h-4 w-4" /> },
  update_campaign: { label: "Update campaign", icon: <Zap className="h-4 w-4" /> },
  stop: { label: "Stop workflow", icon: <Square className="h-4 w-4" /> },
};
const CHECKS: [string, string][] = [["consent", "Communication consent exists"], ["not_completed", "Review request not completed"], ["clicked", "Customer clicked the link"], ["reviewed_on", "Already reviewed on platform"], ["not_reviewed_on", "Not yet reviewed on platform"], ["under_max_followups", "Under follow-up limit"], ["not_opted_out", "Not opted out"]];

type Run = { id: string; status: string; isTest: boolean; contact: string; createdAt: string; resumeAt: string | null; error: string | null; log: { at: string; step: number; type: string; result: string }[] };

export function AutomationEditor({ id, initial, templates, runs }: { id: string | null; initial: AutomationInput; templates: { id: string; name: string; channel: string }[]; runs: Run[] }) {
  const router = useRouter();
  const toast = useToast();
  const { confirm, node } = useConfirm();
  const [pending, start] = useTransition();
  const [v, setV] = useState<AutomationInput>(initial);
  const [q, setQ] = useState("");
  const [opts, setOpts] = useState<{ id: string; firstName: string; lastName: string | null }[]>([]);
  const [testContact, setTestContact] = useState("");
  useEffect(() => {
    const t = setTimeout(() => listContactsForPicker(q).then(setOpts), 200);
    return () => clearTimeout(t);
  }, [q]);
  const steps = v.steps;
  const setStep = (i: number, config: Record<string, unknown>) => setV({ ...v, steps: steps.map((s, j) => (j === i ? { ...s, config: { ...s.config, ...config } } : s)) });
  const move = (i: number, d: -1 | 1) => {
    const n = [...steps];
    const j = i + d;
    if (j < 0 || j >= n.length) return;
    [n[i], n[j]] = [n[j], n[i]];
    setV({ ...v, steps: n });
  };
  const add = (type: string) => setV({ ...v, steps: [...steps, { type: type as "wait", config: type === "wait" ? { days: 3 } : type === "condition" ? { check: "not_completed", stopIfFalse: true } : {} }] });

  const cfgFields = (s: AutomationInput["steps"][number], i: number) => {
    const c = s.config as Record<string, string | number | boolean>;
    if (s.type.startsWith("send_")) {
      const ch = s.type.replace("send_", "");
      return (
        <select className="input" value={String(c.templateId ?? templates.find((t) => t.name === c.template)?.id ?? "")} onChange={(e) => setStep(i, { templateId: e.target.value, template: templates.find((t) => t.id === e.target.value)?.name })} aria-label="Template">
          <option value="">Choose a {ch} template</option>
          {templates.filter((t) => t.channel === ch).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
        </select>
      );
    }
    if (s.type === "wait") return <div className="flex gap-2"><input type="number" min={0} className="input" value={Number(c.days ?? 0)} onChange={(e) => setStep(i, { days: Number(e.target.value) })} aria-label="Days" /><span className="self-center text-[0.8rem] text-muted">days</span><input type="number" min={0} max={23} className="input" value={Number(c.hours ?? 0)} onChange={(e) => setStep(i, { hours: Number(e.target.value) })} aria-label="Hours" /><span className="self-center text-[0.8rem] text-muted">hours</span></div>;
    if (s.type === "condition")
      return (
        <div className="grid gap-2 sm:grid-cols-2">
          <select className="input" value={String(c.check ?? "")} onChange={(e) => setStep(i, { check: e.target.value })} aria-label="Condition">{CHECKS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
          {String(c.check).includes("reviewed_on") ? <input className="input" placeholder="platform key, e.g. google_business" value={String(c.platform ?? "")} onChange={(e) => setStep(i, { platform: e.target.value })} /> : String(c.check) === "under_max_followups" ? <input type="number" className="input" value={Number(c.max ?? 2)} onChange={(e) => setStep(i, { max: Number(e.target.value) })} aria-label="Max follow-ups" /> : <span className="self-center text-[0.78rem] text-muted">Stops the workflow if false</span>}
        </div>
      );
    if (s.type === "update_status") return <select className="input" value={String(c.stage ?? "")} onChange={(e) => setStep(i, { stage: e.target.value })} aria-label="Stage">{PIPELINE_STAGES.map((p) => <option key={p.key} value={p.key}>{p.label}</option>)}</select>;
    if (s.type === "add_tag") return <input className="input" placeholder="tag" value={String(c.tag ?? "")} onChange={(e) => setStep(i, { tag: e.target.value })} aria-label="Tag" />;
    if (s.type === "create_task") return <div className="grid gap-2 sm:grid-cols-3"><input className="input sm:col-span-2" placeholder="Task title" value={String(c.title ?? "")} onChange={(e) => setStep(i, { title: e.target.value })} /><input type="number" className="input" placeholder="due in days" value={Number(c.dueDays ?? 1)} onChange={(e) => setStep(i, { dueDays: Number(e.target.value) })} /></div>;
    if (s.type === "assign") return <input className="input" placeholder="Team member name" value={String(c.assignee ?? "")} onChange={(e) => setStep(i, { assignee: e.target.value })} />;
    if (s.type === "notify") return <input className="input" placeholder="Notification title" value={String(c.title ?? "")} onChange={(e) => setStep(i, { title: e.target.value })} />;
    if (s.type === "update_campaign") return <div className="grid gap-2 sm:grid-cols-2"><input className="input" placeholder="Campaign ID" value={String(c.campaignId ?? "")} onChange={(e) => setStep(i, { campaignId: e.target.value })} /><select className="input" value={String(c.status ?? "completed")} onChange={(e) => setStep(i, { status: e.target.value })}><option value="paused">Paused</option><option value="completed">Completed</option></select></div>;
    return null;
  };

  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
      <div className="space-y-4">
        <div className="card grid gap-3 p-5 sm:grid-cols-[1fr_1fr_auto]">
          <label className="block"><span className="label">Name</span><input className="input" value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} /></label>
          <label className="block"><span className="label">Trigger</span><select className="input" value={v.trigger} onChange={(e) => setV({ ...v, trigger: e.target.value as "contact_created" })}>{TRIGGERS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
          <label className="flex items-center gap-2 self-end pb-2 text-[0.88rem]"><input type="checkbox" className="h-4 w-4 accent-[#00b4ff]" checked={v.active} onChange={(e) => setV({ ...v, active: e.target.checked })} /> Active</label>
          {v.trigger === "contact_tagged" ? <label className="block"><span className="label">Tag</span><input className="input" value={String((v.triggerConfig as { tag?: string })?.tag ?? "")} onChange={(e) => setV({ ...v, triggerConfig: { tag: e.target.value } })} /></label> : null}
        </div>
        <ol className="space-y-0">
          <li className="mx-auto w-fit rounded-full border border-blue/40 bg-blue/10 px-4 py-1.5 text-[0.8rem] font-semibold text-blue">When: {TRIGGERS.find((t) => t[0] === v.trigger)?.[1]}</li>
          {steps.map((s, i) => (
            <li key={i} className="relative pt-6">
              <span className="absolute top-0 left-1/2 h-6 w-px bg-line-strong" />
              <div className="card p-4">
                <div className="mb-2 flex items-center gap-2">
                  <span className="grid h-7 w-7 place-items-center rounded-lg bg-elev text-cyan">{STEP_INFO[s.type]?.icon}</span>
                  <span className="text-[0.88rem] font-semibold">{i + 1}. {STEP_INFO[s.type]?.label}</span>
                  <span className="ml-auto flex gap-1">
                    <button className="btn-ghost btn-sm" onClick={() => move(i, -1)} aria-label="Move up"><ArrowUp className="h-3.5 w-3.5" /></button>
                    <button className="btn-ghost btn-sm" onClick={() => move(i, 1)} aria-label="Move down"><ArrowDown className="h-3.5 w-3.5" /></button>
                    <button className="btn-ghost btn-sm text-red" onClick={() => setV({ ...v, steps: steps.filter((_, j) => j !== i) })} aria-label="Remove step"><Trash2 className="h-3.5 w-3.5" /></button>
                  </span>
                </div>
                {cfgFields(s, i)}
              </div>
            </li>
          ))}
          <li className="relative pt-6">
            <span className="absolute top-0 left-1/2 h-6 w-px bg-line-strong" />
            <select className="input mx-auto block w-fit" value="" onChange={(e) => e.target.value && add(e.target.value)} aria-label="Add step">
              <option value="">+ Add step…</option>
              {Object.entries(STEP_INFO).map(([k, i]) => <option key={k} value={k}>{i.label}</option>)}
            </select>
          </li>
        </ol>
        <div className="flex justify-between">
          {id ? <button className="btn-danger" onClick={async () => { if (await confirm("Delete this automation and its run history?")) start(async () => { await deleteAutomation(id); router.push("/automations"); }); }}><Trash2 className="h-4 w-4" /> Delete</button> : <span />}
          <button className="btn-primary" disabled={pending} onClick={() => start(async () => { const r = await saveAutomation(id, v); if (r.error) toast("error", r.error); else { toast("ok", "Automation saved"); if (!id) router.push(`/automations/${r.id}`); else router.refresh(); } })}><Plus className="h-4 w-4" /> Save automation</button>
        </div>
      </div>
      <div className="space-y-4">
        {id ? (
          <div className="card p-4">
            <h3 className="h-display mb-2 text-[0.95rem]">Test run</h3>
            <p className="mb-2 text-[0.78rem] text-muted">Runs every step instantly without sending anything. Waits are skipped.</p>
            <input className="input mb-2" placeholder="Search a contact" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search contact" />
            <select className="input mb-2" value={testContact} onChange={(e) => setTestContact(e.target.value)} aria-label="Contact"><option value="">Choose…</option>{opts.map((o) => <option key={o.id} value={o.id}>{o.firstName} {o.lastName}</option>)}</select>
            <button className="btn-secondary w-full" disabled={!testContact || pending} onClick={() => start(async () => { const r = await testRun(id, testContact); if (r.error) toast("error", r.error); else { toast("ok", "Test run finished"); router.refresh(); } })}><FlaskConical className="h-4 w-4" /> Run test</button>
          </div>
        ) : null}
        <div className="card p-4">
          <h3 className="h-display mb-2 text-[0.95rem]">Run history</h3>
          <ul className="max-h-[560px] space-y-2 overflow-y-auto">
            {runs.map((r) => (
              <li key={r.id} className="rounded-lg border border-line p-2.5 text-[0.78rem]">
                <div className="flex items-center justify-between">
                  <span className="font-semibold">{r.contact}{r.isTest ? " · test" : ""}</span>
                  <span className={r.status === "failed" ? "text-red" : r.status === "completed" ? "text-emerald" : "text-amber"}>{r.status}</span>
                </div>
                <p className="text-faint">{new Date(r.createdAt).toLocaleString("en-GB")}{r.resumeAt ? ` · resumes ${new Date(r.resumeAt).toLocaleString("en-GB")}` : ""}</p>
                <ul className="mt-1 space-y-0.5 text-muted">{r.log.map((l, i) => <li key={i}>#{l.step + 1} {l.type}: {l.result}</li>)}</ul>
                {r.status === "failed" ? <button className="btn-secondary btn-sm mt-1.5" onClick={() => start(async () => { const x = await retryRun(r.id); if (x.error) toast("error", x.error); else router.refresh(); })}><RotateCw className="h-3 w-3" /> Retry</button> : null}
              </li>
            ))}
            {!runs.length ? <li className="text-[0.82rem] text-muted">No runs yet.</li> : null}
          </ul>
        </div>
      </div>
      {node}
    </div>
  );
}
