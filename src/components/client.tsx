"use client";

import { animate, motion, useInView, useMotionValue, useReducedMotion, useTransform } from "framer-motion";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { CheckCircle2, Copy, Info, X, XCircle } from "lucide-react";

/* ───────── Toasts ───────── */

type Toast = { id: number; kind: "ok" | "error" | "info"; text: string };
const ToastCtx = createContext<(kind: Toast["kind"], text: string) => void>(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Toast[]>([]);
  const push = useCallback((kind: Toast["kind"], text: string) => {
    const id = Date.now() + Math.random();
    setItems((s) => [...s, { id, kind, text }]);
    setTimeout(() => setItems((s) => s.filter((t) => t.id !== id)), 4500);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed right-4 bottom-4 z-[100] flex w-[min(380px,calc(100vw-2rem))] flex-col gap-2" role="status" aria-live="polite">
        {items.map((t) => (
          <motion.div key={t.id} initial={{ opacity: 0, y: 12, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} className="glass pointer-events-auto flex items-start gap-3 px-4 py-3 text-[0.86rem] shadow-2xl">
            {t.kind === "ok" ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald" /> : t.kind === "error" ? <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red" /> : <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue" />}
            <p className="flex-1 text-fg">{t.text}</p>
            <button className="text-faint hover:text-fg" onClick={() => setItems((s) => s.filter((x) => x.id !== t.id))} aria-label="Dismiss">
              <X className="h-4 w-4" />
            </button>
          </motion.div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

/* ───────── Dialog ───────── */

export function Dialog({ open, onClose, title, children, wide, footer }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean; footer?: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    ref.current?.querySelector<HTMLElement>("input,textarea,select,button")?.focus();
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[90] flex items-end justify-center bg-black/60 backdrop-blur-sm sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label={title} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <motion.div ref={ref} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className={`card flex max-h-[94vh] w-full flex-col overflow-hidden rounded-b-none sm:rounded-2xl ${wide ? "max-w-3xl" : "max-w-lg"}`}>
        <header className="flex items-center justify-between border-b border-line px-5 py-3.5">
          <h2 className="h-display text-[1rem]">{title}</h2>
          <button onClick={onClose} className="btn-ghost btn-sm" aria-label="Close">
            <X className="h-4 w-4" />
          </button>
        </header>
        <div className="overflow-y-auto p-5">{children}</div>
        {footer ? <footer className="flex justify-end gap-2 border-t border-line px-5 py-3">{footer}</footer> : null}
      </motion.div>
    </div>
  );
}

export function useConfirm() {
  const [state, setState] = useState<{ text: string; resolve: (v: boolean) => void } | null>(null);
  const confirm = (text: string) => new Promise<boolean>((resolve) => setState({ text, resolve }));
  const node = (
    <Dialog
      open={!!state}
      onClose={() => {
        state?.resolve(false);
        setState(null);
      }}
      title="Please confirm"
      footer={
        <>
          <button
            className="btn-secondary"
            onClick={() => {
              state?.resolve(false);
              setState(null);
            }}
          >
            Cancel
          </button>
          <button
            className="btn-danger"
            onClick={() => {
              state?.resolve(true);
              setState(null);
            }}
          >
            Confirm
          </button>
        </>
      }
    >
      <p className="text-[0.9rem] text-fg">{state?.text}</p>
    </Dialog>
  );
  return { confirm, node };
}

/* ───────── Animated number ───────── */

export function Counter({ value, decimals = 0, suffix = "" }: { value: number; decimals?: number; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const reduce = useReducedMotion();
  const mv = useMotionValue(0);
  const text = useTransform(mv, (v) => v.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals }) + suffix);
  useEffect(() => {
    if (!inView) return;
    if (reduce) {
      mv.set(value);
      return;
    }
    const c = animate(mv, value, { duration: 1.1, ease: [0.22, 1, 0.36, 1] });
    return () => c.stop();
  }, [inView, value, mv, reduce]);
  return <motion.span ref={ref}>{text}</motion.span>;
}

export function CopyButton({ text, label = "Copy", className = "btn-secondary btn-sm" }: { text: string; label?: string; className?: string }) {
  const toast = useToast();
  return (
    <button
      type="button"
      className={className}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          toast("ok", "Copied to clipboard");
        } catch {
          toast("error", "Could not copy. Select the text and copy it manually.");
        }
      }}
    >
      <Copy className="h-3.5 w-3.5" /> {label}
    </button>
  );
}
