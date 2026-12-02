"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { BadgeCheck, Flag, Sparkles } from "lucide-react";
import { saveResponse, setReviewFields, suggestReply } from "@/app/actions/reviews";
import { useToast } from "../client";

type Props = { id: string; flagged: boolean; verification: string; assignee: string | null; notes: string | null; url: string | null; responses: { id: string; body: string; status: string; author: string; createdAt: string }[]; canWrite: boolean };

export function ReviewWorkbench(p: Props) {
  const router = useRouter();
  const toast = useToast();
  const [pending, start] = useTransition();
  const [draft, setDraft] = useState(p.responses.find((r) => r.status === "draft")?.body ?? "");
  const [assignee, setAssignee] = useState(p.assignee ?? "");
  const [notes, setNotes] = useState(p.notes ?? "");
  const run = (fn: () => Promise<{ ok?: boolean; error?: string }>, ok: string) =>
    start(async () => {
      const r = await fn();
      if (r.error) toast("error", r.error);
      else {
        toast("ok", ok);
        router.refresh();
      }
    });

  return (
    <div className="space-y-4">
      <div className="card p-4">
        <div className="mb-2 flex items-center justify-between">
          <h3 className="h-display text-[0.95rem]">Reply</h3>
          {p.canWrite ? (
            <button className="btn-ghost btn-sm" disabled={pending} onClick={() => start(async () => setDraft(await suggestReply(p.id)))}>
              <Sparkles className="h-3.5 w-3.5" /> Suggest a reply
            </button>
          ) : null}
        </div>
        <textarea className="input min-h-[140px]" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Write a reply. Post it on the platform, then mark it as posted here." disabled={!p.canWrite} aria-label="Reply" />
        {p.canWrite ? (
          <div className="mt-2 flex flex-wrap justify-end gap-2">
            <button className="btn-secondary btn-sm" disabled={pending || !draft.trim()} onClick={() => run(() => saveResponse(p.id, draft, false), "Draft saved")}>
              Save draft
            </button>
            {p.url ? (
              <a className="btn-secondary btn-sm" href={p.url} target="_blank" rel="noopener noreferrer">
                Open on platform
              </a>
            ) : null}
            <button className="btn-primary btn-sm" disabled={pending || !draft.trim()} onClick={() => run(() => saveResponse(p.id, draft, true), "Marked as posted")}>
              Mark as posted
            </button>
          </div>
        ) : null}
        <p className="mt-2 text-[0.72rem] text-faint">Replies are posted on the review platform. Automatic posting needs an authorised integration (e.g. Google Business Profile).</p>
        {p.responses.length ? (
          <ul className="mt-4 space-y-2 border-t border-line pt-3">
            {p.responses.map((r) => (
              <li key={r.id} className="rounded-lg bg-elev/60 p-3 text-[0.82rem]">
                <p className="mb-1 text-[0.72rem] text-faint">
                  {r.status === "posted" ? "Posted" : "Draft"} by {r.author} · {new Date(r.createdAt).toLocaleString("en-GB")}
                </p>
                <p className="whitespace-pre-line">{r.body}</p>
              </li>
            ))}
          </ul>
        ) : null}
      </div>

      {p.canWrite ? (
        <div className="card space-y-3 p-4">
          <h3 className="h-display text-[0.95rem]">Manage</h3>
          <div className="flex flex-wrap gap-2">
            <button className={p.flagged ? "btn-danger btn-sm" : "btn-secondary btn-sm"} disabled={pending} onClick={() => run(() => setReviewFields(p.id, { flagged: !p.flagged }), p.flagged ? "Flag removed" : "Flagged")}>
              <Flag className="h-3.5 w-3.5" /> {p.flagged ? "Flagged" : "Flag for attention"}
            </button>
            {p.verification === "unverified" ? (
              <button className="btn-secondary btn-sm" disabled={pending} onClick={() => run(() => setReviewFields(p.id, { verification: "verified" }), "Marked verified")}>
                <BadgeCheck className="h-3.5 w-3.5" /> I checked it is live: mark verified
              </button>
            ) : null}
          </div>
          <label className="block">
            <span className="label">Assigned to</span>
            <input className="input" value={assignee} onChange={(e) => setAssignee(e.target.value)} onBlur={() => assignee !== (p.assignee ?? "") && run(() => setReviewFields(p.id, { assignee: assignee || null }), "Assigned")} />
          </label>
          <label className="block">
            <span className="label">Internal notes</span>
            <textarea className="input min-h-[80px]" value={notes} onChange={(e) => setNotes(e.target.value)} onBlur={() => notes !== (p.notes ?? "") && run(() => setReviewFields(p.id, { internalNotes: notes }), "Notes saved")} />
          </label>
        </div>
      ) : null}
    </div>
  );
}
