"use client";

import Link from "next/link";
import { useActionState } from "react";
import { requestReset } from "@/app/actions/auth";
import { AuthFrame } from "../AuthFrame";

export default function ForgotPage() {
  const [state, action, pending] = useActionState(requestReset, {});
  return (
    <AuthFrame title="Reset password" subtitle="We will email you a link that works for one hour.">
      {state?.ok ? (
        <p className="text-[0.9rem] text-muted">If an account exists for that email, a reset link is on its way. <Link href="/login" className="text-blue">Back to sign in</Link></p>
      ) : (
        <form action={action} className="space-y-4">
          <div>
            <label htmlFor="email" className="label">Email</label>
            <input id="email" name="email" type="email" required className="input" />
          </div>
          {state?.error ? <p className="text-[0.85rem] text-red">{state.error}</p> : null}
          <button className="btn-primary w-full" disabled={pending}>Send reset link</button>
        </form>
      )}
    </AuthFrame>
  );
}
