import type { ReactNode } from "react";

export function AuthFrame({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="mesh grid min-h-dvh place-items-center px-4 py-10">
      <span aria-hidden className="aurora-3" />
      <span aria-hidden className="grid-bg" />
      <div className="w-full max-w-[420px]">
        <div className="mb-8 text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/logo-dark-descriptor.png" alt="MADVERT LABS, Digital Marketing & Growth Systems" className="mx-auto hidden w-[260px] dark:block" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/logo-light-descriptor.png" alt="MADVERT LABS, Digital Marketing & Growth Systems" className="mx-auto block w-[260px] dark:hidden" />
          <h1 className="h-display mt-6 text-[1.9rem]"><span className="text-grad-anim">Authority OS</span></h1>
          <p className="mt-1 text-[0.85rem] text-muted">Build Trust. Expand Visibility. Own Your Authority.</p>
        </div>
        <div className="grad-border p-6 sm:p-7">
          <h2 className="h-display text-[1.1rem]">{title}</h2>
          <p className="mb-5 text-[0.85rem] text-muted">{subtitle}</p>
          {children}
        </div>
      </div>
    </div>
  );
}
