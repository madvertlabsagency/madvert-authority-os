import type { ReactNode } from "react";

export function AuthFrame({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="mesh grid min-h-dvh place-items-center px-4 py-10">
      <div className="w-full max-w-[420px]">
        <div className="mb-8 text-center">
          <span className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-grad text-lg font-black text-[#04101f] shadow-[0_10px_30px_-8px_rgba(0,180,255,0.8)]">M</span>
          <p className="eyebrow">MADVERT LABS</p>
          <h1 className="h-display mt-2 text-[1.7rem]"><span className="text-grad">Authority OS</span></h1>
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
