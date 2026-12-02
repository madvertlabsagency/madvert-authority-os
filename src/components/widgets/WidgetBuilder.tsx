"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Plus, Trash2 } from "lucide-react";
import { deleteWidget, saveWidget } from "@/app/actions/testimonials";
import { REVIEW_PLATFORMS } from "@/lib/defaults";
import { platformLabel } from "@/lib/platforms";
import { CopyButton, useToast } from "../client";

type W = { id: string; name: string; type: string; theme: string; platforms: string[]; minRating: number; maxItems: number; publicKey: string; isDemo: boolean };
const TYPES = [["carousel", "Review carousel"], ["grid", "Review grid"], ["cards", "Testimonial cards"], ["badge", "Floating reputation badge"], ["video_wall", "Video testimonial wall"], ["summary", "Rating summary"]] as const;

export function WidgetBuilder({ widgets, base, canWrite }: { widgets: W[]; base: string; canWrite: boolean }) {
  const router = useRouter();
  const toast = useToast();
  const [pending, start] = useTransition();
  const [sel, setSel] = useState<W | null>(widgets[0] ?? null);
  const [v, setV] = useState(sel ?? { id: "", name: "New widget", type: "carousel", theme: "dark", platforms: [], minRating: 4, maxItems: 9, publicKey: "", isDemo: false });
  const pick = (w: W | null) => {
    setSel(w);
    setV(w ?? { id: "", name: "New widget", type: "carousel", theme: "dark", platforms: [], minRating: 4, maxItems: 9, publicKey: "", isDemo: false });
  };
  const src = v.publicKey ? `${base}/w/${v.publicKey}` : "";
  const embed = src ? `<iframe src="${src}" title="${v.name}" style="width:100%;border:0;min-height:${v.type === "badge" ? 70 : 320}px" loading="lazy" id="mao-${v.publicKey}"></iframe>\n<script>addEventListener("message",function(e){if(e.data&&e.data.mao==="${v.publicKey}"){document.getElementById("mao-${v.publicKey}").style.height=e.data.h+"px"}})</script>` : "";
  return (
    <div className="grid gap-5 lg:grid-cols-[260px_minmax(0,1fr)]">
      <div className="card p-2">
        {widgets.map((w) => (
          <button key={w.id} onClick={() => pick(w)} className={`block w-full rounded-lg px-3 py-2 text-left text-[0.85rem] ${sel?.id === w.id ? "bg-elev text-fg" : "text-muted hover:bg-elev/50"}`}>
            {w.name} {w.isDemo ? <span className="text-[0.7rem] text-[#a593ff]">demo</span> : null}
            <span className="block text-[0.72rem] text-faint">{TYPES.find((t) => t[0] === w.type)?.[1]}</span>
          </button>
        ))}
        {canWrite ? <button className="btn-ghost btn-sm mt-1 w-full" onClick={() => pick(null)}><Plus className="h-3.5 w-3.5" /> New widget</button> : null}
      </div>
      <div className="space-y-5">
        <div className="card grid gap-3 p-5 sm:grid-cols-2">
          <label className="block"><span className="label">Name</span><input className="input" value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} /></label>
          <label className="block"><span className="label">Type</span><select className="input" value={v.type} onChange={(e) => setV({ ...v, type: e.target.value })}>{TYPES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
          <label className="block"><span className="label">Theme</span><select className="input" value={v.theme} onChange={(e) => setV({ ...v, theme: e.target.value })}><option value="dark">Dark</option><option value="light">Light</option></select></label>
          <label className="block"><span className="label">Max items</span><input type="number" className="input" value={v.maxItems} min={1} max={30} onChange={(e) => setV({ ...v, maxItems: Number(e.target.value) })} /></label>
          <fieldset className="sm:col-span-2"><legend className="label">Count ratings from (empty = all platforms)</legend>
            <div className="flex flex-wrap gap-2">{REVIEW_PLATFORMS.filter((p) => p !== "other").map((p) => (
              <label key={p} className="chip cursor-pointer border-line-strong bg-elev px-2.5 py-1 text-muted"><input type="checkbox" className="accent-[#00b4ff]" checked={v.platforms.includes(p)} onChange={(e) => setV({ ...v, platforms: e.target.checked ? [...v.platforms, p] : v.platforms.filter((x) => x !== p) })} /> {platformLabel(p)}</label>
            ))}</div>
          </fieldset>
          <p className="text-[0.75rem] text-muted sm:col-span-2">Widgets show approved testimonials whose authors allowed website use, plus an aggregate rating from verified reviews. Third-party review text is not republished.</p>
          {canWrite ? (
            <div className="flex justify-between sm:col-span-2">
              {sel ? <button className="btn-danger btn-sm" onClick={() => start(async () => { await deleteWidget(sel.id); toast("ok", "Widget deleted"); pick(null); router.refresh(); })}><Trash2 className="h-3.5 w-3.5" /> Delete</button> : <span />}
              <button className="btn-primary" disabled={pending} onClick={() => start(async () => { const r = await saveWidget(sel?.id ?? null, v); if (r.error) toast("error", r.error); else { toast("ok", "Widget saved"); router.refresh(); } })}>Save widget</button>
            </div>
          ) : null}
        </div>
        {src ? (
          <>
            <div className="card p-5">
              <div className="mb-2 flex items-center justify-between"><h3 className="h-display text-[0.98rem]">Embed code</h3><CopyButton text={embed} label="Copy embed code" /></div>
              <pre className="overflow-x-auto rounded-lg border border-line bg-bg-2 p-3 text-[0.75rem] text-muted">{embed}</pre>
            </div>
            <div className="card p-5"><h3 className="h-display mb-3 text-[0.98rem]">Preview (saved version)</h3><iframe key={src + v.type + v.theme} src={src.replace(/^https?:\/\/[^/]+/, "")} title="Widget preview" className="h-[420px] w-full rounded-xl border border-line" /></div>
          </>
        ) : <p className="text-[0.85rem] text-muted">Save the widget to get its embed code.</p>}
      </div>
    </div>
  );
}
