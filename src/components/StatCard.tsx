import Link from "next/link";
import type { ReactNode } from "react";
import { TrendingUp } from "lucide-react";
import { Counter } from "./client";
import { Icon3D, type IconTone } from "./Icon3D";

const TONES: IconTone[] = ["brand", "violet", "cyan", "blue", "emerald", "pink", "amber"];
const toneFor = (label: string) => TONES[[...label].reduce((a, c) => a + c.charCodeAt(0), 0) % TONES.length];

export function StatCard({ label, value, decimals = 0, suffix = "", hint, href, accent, icon, trend, tone }: { label: string; value: number | null; decimals?: number; suffix?: string; hint?: ReactNode; href?: string; accent?: boolean; icon?: ReactNode; trend?: number | null; tone?: IconTone }) {
  const body = (
    <div className={`${accent ? "grad-border" : "card"} group relative h-full overflow-hidden p-4 transition hover:-translate-y-1`}>
      <span aria-hidden className="pointer-events-none absolute -top-10 -right-10 h-28 w-28 rounded-full opacity-0 blur-2xl transition duration-500 group-hover:opacity-60" style={{ background: "radial-gradient(circle, rgba(0,198,255,0.5), transparent 70%)" }} />
      <div className="flex items-start justify-between gap-2">
        <p className="text-[0.7rem] font-semibold tracking-[0.06em] text-muted uppercase">{label}</p>
        <Icon3D tone={tone ?? toneFor(label)} size={34}>{icon ?? <TrendingUp className="h-4 w-4" />}</Icon3D>
      </div>
      <p className="num mt-1 text-[1.75rem] leading-none font-extrabold text-fg">{value == null ? <span className="text-faint">-</span> : <Counter value={value} decimals={decimals} suffix={suffix} />}</p>
      <div className="mt-2 flex flex-wrap items-center gap-2 text-[0.74rem] text-muted">
        {trend != null ? <span className={`rounded-full px-1.5 py-0.5 font-semibold ${trend >= 0 ? "bg-emerald/10 text-emerald" : "bg-red/10 text-red"}`}>{trend >= 0 ? "▲" : "▼"} {Math.abs(trend)}%</span> : null}
        {hint}
      </div>
    </div>
  );
  return href ? (
    <Link href={href} className="block h-full rounded-2xl focus-visible:ring-3 focus-visible:ring-blue/40 focus-visible:outline-none">
      {body}
    </Link>
  ) : (
    body
  );
}
