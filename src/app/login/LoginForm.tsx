"use client";

import Link from "next/link";
import { useActionState } from "react";
import { login } from "@/app/actions/auth";

export function LoginForm({ next, notice }: { next?: string; notice?: string }) {
  const [state, action, pending] = useActionState(login, {});
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="next" value={next ?? "/"} />
      {notice ? <p className="rounded-lg border border-emerald/30 bg-emerald/10 px-3 py-2 text-[0.85rem] text-emerald">{notice}</p> : null}
      <div>
        <label htmlFor="email" className="label">Email</label>
        <input id="email" name="email" type="email" autoComplete="email" required className="input" />
      </div>
      <div>
        <div className="flex items-center justify-between">
          <label htmlFor="password" className="label">Password</label>
          <Link href="/forgot" className="mb-1.5 text-[0.75rem] text-blue hover:underline">Forgot password?</Link>
        </div>
        <input id="password" name="password" type="password" autoComplete="current-password" required className="input" />
      </div>
      {state?.error ? <p className="rounded-lg border border-red/30 bg-red/10 px-3 py-2 text-[0.85rem] text-red" role="alert">{state.error}</p> : null}
      <button className="btn-primary w-full !py-2.5" disabled={pending}>{pending ? "Signing in…" : "Sign in"}</button>
    </form>
  );
}
