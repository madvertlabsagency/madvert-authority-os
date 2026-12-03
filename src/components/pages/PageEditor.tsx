"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ArrowDown, ArrowUp, Copy, ExternalLink, Monitor, Plus, Smartphone, Trash2 } from "lucide-react";
import { createPage, deletePage, savePage, type PageInput } from "@/app/actions/pages";
import { PAGE_TEMPLATES, TEMPLATE_INFO } from "@/lib/defaults";
import { REVIEW_PLATFORMS } from "@/lib/defaults";
import { platformLabel } from "@/lib/platforms";
import { CopyButton, useConfirm, useToast } from "../client";

export function PageEditor({ id, initial, publicUrl, qr, canWrite }: { id: string; initial: PageInput; publicUrl: string; qr: string; canWrite: boolean }) {
  const router = useRouter();
  const toast = useToast();
  const { confirm, node } = useConfirm();
  const [pending, start] = useTransition();
  const [v, setV] = useState<PageInput>(initial);
  const [device, setDevice] = useState<"desktop" | "mobile">("mobile");
  const [previewKey, setPreviewKey] = useState(0);
  const set = <K extends keyof PageInput>(k: K, val: PageInput[K]) => setV((s) => ({ ...s, [k]: val }));
  const plats = v.platforms;
  const setPlat = (i: number, patch: Partial<PageInput["platforms"][number]>) => set("platforms", plats.map((p, j) => (j === i ? { ...p, ...patch } : p)));
  const movePlat = (i: number, d: -1 | 1) => {
    const n = [...plats];
    const j = i + d;
    if (j < 0 || j >= n.length) return;
    [n[i], n[j]] = [n[j], n[i]];
    set("platforms", n);
  };
  const tracked = v.utmCampaign ? `${publicUrl}?utm_source=review_page&utm_campaign=${encodeURIComponent(v.utmCampaign)}` : publicUrl;

  const save = () =>
    start(async () => {
      const r = await savePage(id, v);
      if (r.error) toast("error", r.error);
      else {
        toast("ok", "Page saved");
        setPreviewKey((k) => k + 1);
        router.refresh();
      }
    });

  const toggle = (k: "askRating" | "allowWritten" | "allowVideo" | "allowAudio" | "showCopyTool" | "published", label: string) => (
    <label className="flex items-center justify-between rounded-lg border border-line px-3 py-2 text-[0.84rem]">
      {label}
      <input type="checkbox" className="h-4 w-4 accent-[#00b4ff]" checked={!!v[k]} onChange={(e) => set(k, e.target.checked)} disabled={!canWrite} />
    </label>
  );

  return (
    <div className="grid gap-5 2xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="space-y-5">
        <section className="card grid gap-4 p-5 sm:grid-cols-2">
          <label className="block"><span className="label">Page name</span><input className="input" value={v.name} onChange={(e) => set("name", e.target.value)} disabled={!canWrite} /></label>
          <label className="block"><span className="label">Slug</span><input className="input" value={v.slug} onChange={(e) => set("slug", e.target.value)} disabled={!canWrite} /></label>
          <label className="block sm:col-span-2"><span className="label">Headline</span><input className="input" value={v.headline} onChange={(e) => set("headline", e.target.value)} disabled={!canWrite} /></label>
          <label className="block sm:col-span-2"><span className="label">Supporting text</span><textarea className="input min-h-[70px]" value={v.subtext} onChange={(e) => set("subtext", e.target.value)} disabled={!canWrite} /></label>
          <label className="block"><span className="label">Logo URL (optional)</span><input className="input" placeholder="https://" value={v.logoUrl} onChange={(e) => set("logoUrl", e.target.value)} disabled={!canWrite} /></label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block"><span className="label">Brand colour</span><input type="color" className="input !h-10 !p-1" value={v.brandColor} onChange={(e) => set("brandColor", e.target.value)} disabled={!canWrite} /></label>
            <label className="block"><span className="label">Accent colour</span><input type="color" className="input !h-10 !p-1" value={v.accentColor} onChange={(e) => set("accentColor", e.target.value)} disabled={!canWrite} /></label>
          </div>
          <label className="block sm:col-span-2"><span className="label">Thank-you message</span><input className="input" value={v.thankYou} onChange={(e) => set("thankYou", e.target.value)} disabled={!canWrite} /></label>
        </section>

        <section className="card p-5">
          <h3 className="h-display mb-3 text-[0.98rem]">Template</h3>
          <div className="grid gap-2 sm:grid-cols-3">
            {PAGE_TEMPLATES.map((t) => (
              <button key={t} type="button" disabled={!canWrite} onClick={() => set("template", t)} className={`rounded-xl border p-3 text-left transition ${v.template === t ? "border-blue bg-blue/10" : "border-line hover:border-line-strong"}`}>
                <span className={`mb-2 block h-10 rounded-lg ${t === "minimal_corporate" || t === "elegant_light" ? "bg-gradient-to-br from-white to-slate-200" : "bg-gradient-to-br from-[#dff3ff] via-[#eef0ff] to-[#e6dcff]"}`} />
                <span className="block text-[0.82rem] font-semibold">{TEMPLATE_INFO[t].name}</span>
                <span className="block text-[0.72rem] text-muted">{TEMPLATE_INFO[t].desc}</span>
              </button>
            ))}
          </div>
        </section>

        <section className="card p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="h-display text-[0.98rem]">Review destinations</h3>
            {canWrite ? (
              <select className="input !w-auto !py-1.5 text-[0.8rem]" value="" onChange={(e) => e.target.value && set("platforms", [...plats, { platform: e.target.value, label: `Review us on ${platformLabel(e.target.value)}`, url: "", enabled: true }])} aria-label="Add platform">
                <option value="">Add platform…</option>
                {REVIEW_PLATFORMS.map((p) => (
                  <option key={p} value={p}>{platformLabel(p)}</option>
                ))}
              </select>
            ) : null}
          </div>
          <p className="mb-3 text-[0.78rem] text-muted">Every visitor sees every enabled destination, whatever their rating. Only verified review links should be enabled; platforms without a link stay hidden.</p>
          <ul className="space-y-2">
            {plats.map((p, i) => (
              <li key={i} className="grid gap-2 rounded-xl border border-line p-3 sm:grid-cols-[auto_1fr_1.4fr_auto]">
                <input type="checkbox" aria-label={`Enable ${p.label}`} className="h-4 w-4 self-center accent-[#00b4ff]" checked={p.enabled} onChange={(e) => setPlat(i, { enabled: e.target.checked })} disabled={!canWrite} />
                <input className="input" value={p.label} onChange={(e) => setPlat(i, { label: e.target.value })} aria-label="Button label" disabled={!canWrite} />
                <input className="input" placeholder="https:// verified review link" value={p.url} onChange={(e) => setPlat(i, { url: e.target.value })} aria-label="Review link" disabled={!canWrite} />
                {canWrite ? (
                  <span className="flex gap-1">
                    <button type="button" className="btn-ghost btn-sm" onClick={() => movePlat(i, -1)} aria-label="Move up"><ArrowUp className="h-3.5 w-3.5" /></button>
                    <button type="button" className="btn-ghost btn-sm" onClick={() => movePlat(i, 1)} aria-label="Move down"><ArrowDown className="h-3.5 w-3.5" /></button>
                    <button type="button" className="btn-ghost btn-sm text-red" onClick={() => set("platforms", plats.filter((_, j) => j !== i))} aria-label="Remove"><Trash2 className="h-3.5 w-3.5" /></button>
                  </span>
                ) : null}
              </li>
            ))}
          </ul>
        </section>

        <section className="card grid gap-2 p-5 sm:grid-cols-2">
          {toggle("askRating", "Ask for an optional rating")}
          {toggle("showCopyTool", "Write once, copy & review")}
          {toggle("allowWritten", "Written testimonials")}
          {toggle("allowVideo", "Video testimonials")}
          {toggle("allowAudio", "Audio testimonials")}
          {toggle("published", "Published")}
          <label className="block sm:col-span-2"><span className="label">Campaign tracking (utm_campaign)</span><input className="input" value={v.utmCampaign} onChange={(e) => set("utmCampaign", e.target.value)} disabled={!canWrite} /></label>
        </section>

        {canWrite ? (
          <div className="flex flex-wrap justify-between gap-2">
            <div className="flex gap-2">
              <button className="btn-secondary" disabled={pending} onClick={() => start(async () => { const r = await createPage(id); if (r.error) toast("error", r.error); else router.push(`/pages/${r.id}`); })}><Copy className="h-4 w-4" /> Duplicate</button>
              <button className="btn-danger" disabled={pending} onClick={async () => { if (await confirm("Delete this review page? Personal links that used it will fall back to your first page.")) start(async () => { const r = await deletePage(id); if (r.error) toast("error", r.error); else router.push("/pages"); }); }}><Trash2 className="h-4 w-4" /> Delete</button>
            </div>
            <button className="btn-primary" disabled={pending} onClick={save}>{pending ? "Saving…" : "Save and refresh preview"}</button>
          </div>
        ) : null}
      </div>

      <div className="space-y-5 2xl:sticky 2xl:top-20 2xl:self-start">
        <section className="card p-4">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="h-display text-[0.98rem]">Preview</h3>
            <div className="flex gap-1">
              <button className={`btn-sm ${device === "mobile" ? "btn-secondary" : "btn-ghost"}`} onClick={() => setDevice("mobile")} aria-label="Mobile preview"><Smartphone className="h-4 w-4" /></button>
              <button className={`btn-sm ${device === "desktop" ? "btn-secondary" : "btn-ghost"}`} onClick={() => setDevice("desktop")} aria-label="Desktop preview"><Monitor className="h-4 w-4" /></button>
            </div>
          </div>
          <div className="flex justify-center overflow-hidden rounded-xl border border-line bg-bg-2 p-3">
            <iframe key={previewKey} title="Review page preview" src={`${publicUrl.replace(/^https?:\/\/[^/]+/, "")}?preview=1`} className={`rounded-lg border border-line bg-white ${device === "mobile" ? "h-[680px] w-[375px]" : "h-[640px] w-full"}`} />
          </div>
          <p className="mt-2 text-[0.72rem] text-faint">Preview shows the saved version. Previews do not record visits or feedback.</p>
        </section>
        <section className="card flex flex-wrap items-center gap-4 p-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={qr} alt="QR code for this review page" className="h-32 w-32 rounded-lg bg-white p-1.5" />
          <div className="min-w-0 flex-1 space-y-2">
            <p className="truncate font-mono text-[0.78rem] text-muted">{tracked}</p>
            <div className="flex flex-wrap gap-2">
              <CopyButton text={tracked} label="Copy link" />
              <a className="btn-secondary btn-sm" href={qr} download={`${v.slug}-qr.png`}>Download QR</a>
              <a className="btn-secondary btn-sm" href={publicUrl} target="_blank" rel="noopener noreferrer"><ExternalLink className="h-3.5 w-3.5" /> Open</a>
            </div>
          </div>
        </section>
      </div>
      {node}
    </div>
  );
}

export function NewPageButton() {
  const router = useRouter();
  const toast = useToast();
  const [pending, start] = useTransition();
  return (
    <button className="btn-primary" disabled={pending} onClick={() => start(async () => { const r = await createPage(); if (r.error) toast("error", r.error); else router.push(`/pages/${r.id}`); })}>
      <Plus className="h-4 w-4" /> New review page
    </button>
  );
}
