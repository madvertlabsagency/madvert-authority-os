import Link from "next/link";
import type { ReactNode } from "react";
import { Counter } from "./client";

export function StatCard({ label, value, decimals = 0, suffix = "", hint, href, accent, icon, trend }: { label: string; value: number | null; decimals?: number; suffix?: string; hint?: ReactNode; href?: string; accent?: boolean; icon?: ReactNode; trend?: number | null }) {
  const body = (
    <div className={`${accent ? "grad-border" : "card"} group h-full p-4 transition hover:-translate-y-0.5`}>
      <div className="flex items-start justify-between gap-2">
        <p className="text-[0.72rem] font-semibold tracking-[0.06em] text-muted uppercase">{label}</p>
        {icon ? <span className="text-faint group-hover:text-blue">{icon}</span> : null}
      </div>
      <p className="num mt-2 text-[1.7rem] leading-none font-extrabold text-fg">{value == null ? <span className="text-faint">-</span> : <Counter value={value} decimals={decimals} suffix={suffix} />}</p>
      <div className="mt-2 flex items-center gap-2 text-[0.75rem] text-muted">
        {trend != null ? <span className={trend >= 0 ? "text-emerald" : "text-red"}>{trend >= 0 ? "▲" : "▼"} {Math.abs(trend)}%</span> : null}
        {hint}
      </div>
    </div>
  );
  return href ? (
    <Link href={href} className="block h-full focus-visible:outline-none">
      {body}
    </Link>
  ) : (
    body
  );
}
