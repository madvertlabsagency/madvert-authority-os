import { platformLabel } from "@/lib/platforms";
import { widgetData } from "@/lib/server/widget-data";

export const dynamic = "force-dynamic";
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** Embeddable widget HTML (for an iframe). Shows only approved, consented testimonials and aggregate ratings. */
export async function GET(_req: Request, { params }: { params: Promise<{ key: string }> }) {
  const key = (await params).key;
  const data = await widgetData(key);
  if (!data) return new Response("Not found", { status: 404 });
  const { w, testimonials, summary, brand } = data;
  const dark = w.theme === "dark";
  const c = dark ? { bg: "#080d18", card: "#111c30", fg: "#f5f8ff", mute: "#94a3b8", line: "rgba(148,163,184,.16)" } : { bg: "#ffffff", card: "#f6f8fc", fg: "#0b1220", mute: "#55627a", line: "rgba(15,23,42,.08)" };
  const stars = (v: number) => "★★★★★".slice(0, Math.round(v)) + "☆☆☆☆☆".slice(0, 5 - Math.round(v));
  const avg = summary.avg ? summary.avg.toFixed(1) : "-";
  const plat = summary.platforms.length ? ` on ${summary.platforms.map(platformLabel).join(", ")}` : "";
  const summaryHtml = `<div class="sum"><div class="big">${avg}</div><div><div class="st">${summary.avg ? stars(summary.avg) : ""}</div><div class="mu">${summary.count} verified reviews${esc(plat)}</div></div></div>`;
  const cards = testimonials
    .map((t) => {
      const f = t.files.find((x) => x.kind === "video" || x.kind === "audio");
      const media = f && w.type === "video_wall" ? `<video src="/api/public/media/${t.id}" controls playsinline></video>` : "";
      const body = t.body ? `<blockquote>&ldquo;${esc(t.body.length > 320 ? `${t.body.slice(0, 317)}…` : t.body)}&rdquo;</blockquote>` : "";
      return `<figure>${media}${body}<figcaption>${esc(t.name)}<span>${esc([t.designation, t.companyName].filter(Boolean).join(", "))}</span></figcaption></figure>`;
    })
    .join("");
  let inner: string;
  if (w.type === "badge") inner = `<div class="badge"><b>${avg}</b><span class="st">${summary.avg ? stars(summary.avg) : ""}</span><span class="mu">${summary.count} verified reviews · ${esc(brand)}</span></div>`;
  else if (w.type === "summary") inner = summaryHtml;
  else inner = `${w.type !== "video_wall" ? summaryHtml : ""}<div class="${w.type === "carousel" ? "row" : "grid"}">${cards || `<p class="mu">No published testimonials yet.</p>`}</div>`;
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${esc(brand)} testimonials</title><style>
*{box-sizing:border-box}body{margin:0;background:transparent;font-family:system-ui,-apple-system,Segoe UI,sans-serif;color:${c.fg}}
.wrap{padding:12px;background:${c.bg};border-radius:18px}.mu{color:${c.mute};font-size:12px}.st{color:#F5B942;font-size:18px;letter-spacing:2px}
.sum{display:flex;align-items:center;gap:14px;padding:16px;border:1px solid ${c.line};border-radius:16px;background:${c.card};margin-bottom:12px}.big{font-size:34px;font-weight:800}
.row{display:flex;gap:12px;overflow-x:auto;scroll-snap-type:x mandatory;padding-bottom:6px}.row figure{flex:0 0 280px;scroll-snap-align:start}
.grid{display:grid;gap:12px;grid-template-columns:repeat(auto-fill,minmax(240px,1fr))}
figure{margin:0;padding:16px;border-radius:16px;background:${c.card};border:1px solid ${c.line}}blockquote{margin:0;font-size:14px;line-height:1.55}
figcaption{margin-top:10px;font-size:13px;font-weight:700}figcaption span{display:block;font-weight:400;color:${c.mute};font-size:12px}
video{width:100%;border-radius:12px;background:#000;margin-bottom:10px}.badge{display:inline-flex;align-items:center;gap:10px;padding:10px 14px;border-radius:999px;background:${c.card};border:1px solid ${c.line}}
</style></head><body><div class="wrap">${inner}</div><script>(function(){function s(){parent.postMessage({mao:${JSON.stringify(w.publicKey)},h:document.documentElement.scrollHeight},"*")}addEventListener("load",s);new ResizeObserver(s).observe(document.body)})()</script></body></html>`;
  return new Response(html, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "public, max-age=300", "content-security-policy": "frame-ancestors *" } });
}
