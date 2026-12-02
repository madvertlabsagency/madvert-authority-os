"use client";

import { useActionState } from "react";
import { resetPassword } from "@/app/actions/auth";

export function ResetForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState(resetPassword, {});
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="token" value={token} />
      <div>
        <label htmlFor="password" className="label">New password (10+ characters)</label>
        <input id="password" name="password" type="password" minLength={10} required className="input" autoComplete="new-password" />
      </div>
      {state?.error ? <p className="text-[0.85rem] text-red">{state.error}</p> : null}
      <button className="btn-primary w-full" disabled={pending}>Set password</button>
    </form>
  );
}
