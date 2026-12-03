import type { ReactNode } from "react";

/** Animated gradient hero with floating glass shapes and the MADVERT LABS wordmark. */
export function Hero({ eyebrow, title, description, actions, stats }: { eyebrow: string; title: string; description: string; actions?: ReactNode; stats?: { label: string; value: string }[] }) {
  return (
    <section className="hero shine relative mb-6 overflow-hidden rounded-[28px] p-6 text-white sm:p-8">
      <span aria-hidden className="hero-orb float absolute -top-10 right-[8%] h-36 w-36 rounded-[38%] sm:h-44 sm:w-44" />
      <span aria-hidden className="hero-orb float absolute right-[30%] -bottom-12 h-24 w-24 rounded-full [animation-delay:-2s]" />
      <span aria-hidden className="hero-ring absolute top-6 right-[22%] hidden h-16 w-16 rounded-full md:block" />
      <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0 max-w-2xl">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/logo-dark.png" alt="MADVERT LABS" className="mb-5 h-auto w-[132px] drop-shadow-[0_2px_6px_rgba(0,0,0,0.25)]" />
          <p className="text-[0.7rem] font-bold tracking-[0.2em] text-white/80 uppercase">{eyebrow}</p>
          <h1 className="h-display mt-1.5 text-[1.7rem] leading-tight sm:text-[2.3rem]">{title}</h1>
          <p className="mt-2 text-[0.95rem] text-white/85">{description}</p>
          {actions ? <div className="mt-5 flex flex-wrap gap-2">{actions}</div> : null}
        </div>
        {stats?.length ? (
          <div className="grid grid-cols-3 gap-2 sm:gap-3">
            {stats.map((s) => (
              <div key={s.label} className="rounded-2xl border border-white/25 bg-white/15 px-3 py-3 text-center backdrop-blur-md sm:px-4">
                <p className="num text-[1.35rem] leading-none font-extrabold sm:text-[1.6rem]">{s.value}</p>
                <p className="mt-1 text-[0.64rem] font-semibold tracking-wide text-white/80 uppercase">{s.label}</p>
              </div>
            ))}
          </div>
        ) : null}
      </div>
    </section>
  );
}
