import Link from "next/link";
import type { ReactNode } from "react";
import { Star } from "lucide-react";
import { PageIcon } from "./shell/PageIcon";
import { Icon3D, type IconTone } from "./Icon3D";

export function PageHeader({ eyebrow, title, description, actions, icon, tone = "brand" }: { eyebrow?: string; title: string; description?: ReactNode; actions?: ReactNode; icon?: ReactNode; tone?: IconTone }) {
  return (
    <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex min-w-0 items-start gap-3.5">
        {icon ? <Icon3D tone={tone} size={46} className="float mt-1 hidden sm:grid">{icon}</Icon3D> : <PageIcon />}
        <div className="min-w-0">
          {eyebrow ? <p className="eyebrow mb-1.5">{eyebrow}</p> : null}
          <h1 className="h-display text-[1.55rem] leading-tight break-words text-fg sm:text-[1.9rem]">{title}</h1>
          <span aria-hidden className="mt-2 block h-[3px] w-14 rounded-full bg-grad" />
          {description ? <div className="mt-2 max-w-3xl text-[0.9rem] text-muted">{description}</div> : null}
        </div>
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </header>
  );
}

const TONES: Record<string, string> = {
  blue: "border-blue/30 bg-blue/10 text-blue",
  cyan: "border-cyan/30 bg-cyan/10 text-cyan",
  violet: "border-violet/30 bg-violet/10 text-[#a593ff]",
  green: "border-emerald/30 bg-emerald/10 text-emerald",
  amber: "border-amber/30 bg-amber/10 text-amber",
  red: "border-red/30 bg-red/10 text-red",
  gray: "border-line-strong bg-elev text-muted",
};

export function Badge({ tone = "gray", children, title }: { tone?: keyof typeof TONES | string; children: ReactNode; title?: string }) {
  return (
    <span className={`chip ${TONES[tone] ?? TONES.gray}`} title={title}>
      {children}
    </span>
  );
}

const STATUS_TONE: Record<string, string> = {
  active: "green", verified: "green", synced: "green", approved: "green", live: "green", responded: "green", completed: "green", done: "green", resolved: "green", connected: "green", published: "green", positive: "green",
  in_progress: "blue", submitted: "blue", scheduled: "blue", sent: "blue", opened: "blue", visited: "blue", pitched: "blue", draft: "gray", open: "blue",
  awaiting_verification: "amber", verification_required: "amber", pending: "amber", needs_updating: "amber", unverified: "amber", follow_up: "amber", configuration_required: "amber", neutral: "amber", new: "violet", paused: "amber",
  rejected: "red", lost: "red", error: "red", opted_out: "red", negative: "red", not_eligible: "gray", not_started: "gray", not_connected: "gray", none: "gray", unsupported: "gray",
};
export const humanize = (s: string) => s.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase());
export function StatusBadge({ value, label }: { value?: string | null; label?: string }) {
  if (!value) return <span className="text-faint">-</span>;
  return <Badge tone={STATUS_TONE[value] ?? "gray"}>{label ?? humanize(value)}</Badge>;
}

export function DemoBadge() {
  return (
    <Badge tone="violet" title="Fictional demonstration record">
      Demo
    </Badge>
  );
}

export function Stars({ value, size = 14 }: { value?: number | string | null; size?: number }) {
  if (value == null || value === "") return <span className="text-faint">-</span>;
  const v = Number(value);
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${v} out of 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} width={size} height={size} className={i <= Math.round(v) ? "fill-amber text-amber" : "text-line-strong"} />
      ))}
    </span>
  );
}

export function Empty({ title, description, action, icon }: { title: string; description?: string; action?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-line-strong bg-card/40 px-6 py-14 text-center">
      <Icon3D size={60} className="float mb-4">{icon ?? <Star className="h-7 w-7" />}</Icon3D>
      <p className="h-display text-[1.05rem] text-fg">{title}</p>
      {description ? <p className="mt-1 max-w-md text-[0.88rem] text-muted">{description}</p> : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

export function Section({ title, description, actions, children, className = "" }: { title?: string; description?: string; actions?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`card p-5 ${className}`}>
      {title || actions ? (
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            {title ? <h2 className="h-display text-[1rem] text-fg">{title}</h2> : null}
            {description ? <p className="mt-0.5 text-[0.8rem] text-muted">{description}</p> : null}
          </div>
          {actions}
        </div>
      ) : null}
      {children}
    </section>
  );
}

export function Notice({ tone = "blue", children }: { tone?: "blue" | "amber" | "violet" | "red"; children: ReactNode }) {
  const t = { blue: "border-blue/30 bg-blue/8", amber: "border-amber/30 bg-amber/8", violet: "border-violet/30 bg-violet/8", red: "border-red/30 bg-red/8" }[tone];
  return <div className={`rounded-xl border px-4 py-3 text-[0.85rem] text-fg ${t}`}>{children}</div>;
}

export function LinkOut({ href, children }: { href?: string | null; children?: ReactNode }) {
  if (!href) return <span className="text-faint">-</span>;
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="text-blue hover:underline">
      {children ?? href.replace(/^https?:\/\/(www\.)?/, "").slice(0, 40)}
    </a>
  );
}

export function Tabs({ items, active }: { items: { href: string; label: string; count?: number }[]; active: string }) {
  return (
    <nav className="mb-5 flex gap-1 overflow-x-auto border-b border-line" aria-label="Sections">
      {items.map((t) => (
        <Link key={t.href} href={t.href} className={`-mb-px border-b-2 px-3 py-2 text-[0.85rem] font-semibold whitespace-nowrap transition ${active === t.href ? "border-blue text-fg" : "border-transparent text-muted hover:text-fg"}`}>
          {t.label}
          {t.count != null ? <span className="ml-1.5 text-faint">{t.count}</span> : null}
        </Link>
      ))}
    </nav>
  );
}
