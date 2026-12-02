"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { BadgeCheck, ClipboardList, ExternalLink, PanelsTopLeft, Send } from "lucide-react";
import { addListingToPages, createListingTask, saveListing, verifyListing } from "@/app/actions/brand";
import { CopyButton, useToast } from "../client";

type L = { id: string; status: string; verification: string; profileUrl: string | null; reviewUrl: string | null; publicReviewsUrl: string | null; registrationUrl: string | null; priority: number; completion: number; reviewCount: number | null; rating: string | null; notes: string | null };
const STATUSES = ["not_started", "in_progress", "submitted", "awaiting_verification", "active", "needs_updating", "rejected", "not_eligible"];

export function ListingEditor({ l, homepage, canWrite }: { l: L; homepage: string; canWrite: boolean }) {
  const router = useRouter();
  const toast = useToast();
  const [pending, start] = useTransition();
  const [v, setV] = useState({ status: l.status, verification: l.verification, profileUrl: l.profileUrl ?? "", reviewUrl: l.reviewUrl ?? "", publicReviewsUrl: l.publicReviewsUrl ?? "", registrationUrl: l.registrationUrl ?? "", priority: String(l.priority), completion: String(l.completion), reviewCount: l.reviewCount == null ? "" : String(l.reviewCount), rating: l.rating ?? "", notes: l.notes ?? "" });
  const [vnote, setVnote] = useState("");
  const run = (fn: () => Promise<{ ok?: boolean; error?: string }>, ok: string) =>
    start(async () => {
      const r = await fn();
      if (r.error) toast("error", r.error);
      else {
        toast("ok", ok);
        router.refresh();
      }
    });
  const input = (k: keyof typeof v, label: string, type = "text") => (
    <label className="block">
      <span className="label">{label}</span>
      <div className="flex gap-1.5">
        <input className="input" type={type} value={v[k]} onChange={(e) => setV({ ...v, [k]: e.target.value })} disabled={!canWrite} placeholder={type === "url" ? "https://" : undefined} />
        {type === "url" && v[k] ? (
          <a href={v[k]} target="_blank" rel="noopener noreferrer" className="btn-secondary btn-sm" aria-label={`Open ${label}`}>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        ) : null}
      </div>
    </label>
  );
  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="card grid gap-4 p-5 sm:grid-cols-2">
        <label className="block">
          <span className="label">Status</span>
          <select className="input" value={v.status} onChange={(e) => setV({ ...v, status: e.target.value })} disabled={!canWrite}>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s.replace(/_/g, " ")}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="label">Verification</span>
          <select className="input" value={v.verification} onChange={(e) => setV({ ...v, verification: e.target.value })} disabled={!canWrite}>
            <option value="unverified">Unverified</option>
            <option value="verification_required">Verification Required</option>
            <option value="verified">Verified</option>
          </select>
        </label>
        {input("profileUrl", "Business profile URL", "url")}
        {input("reviewUrl", "Review submission URL", "url")}
        {input("publicReviewsUrl", "Public reviews URL", "url")}
        {input("registrationUrl", "Registration URL", "url")}
        {input("priority", "Priority (1 highest)", "number")}
        {input("completion", "Completion %", "number")}
        {input("reviewCount", "Review count on platform", "number")}
        {input("rating", "Rating on platform", "number")}
        <label className="block sm:col-span-2">
          <span className="label">Notes</span>
          <textarea className="input min-h-[90px]" value={v.notes} onChange={(e) => setV({ ...v, notes: e.target.value })} disabled={!canWrite} />
        </label>
        {canWrite ? (
          <div className="flex justify-end sm:col-span-2">
            <button className="btn-primary" disabled={pending} onClick={() => run(() => saveListing(l.id, v), "Listing saved")}>
              Save listing
            </button>
          </div>
        ) : null}
      </div>
      <div className="space-y-4">
        <div className="card space-y-2 p-4">
          <h3 className="h-display text-[0.95rem]">Quick actions</h3>
          <a className="btn-secondary w-full" href={v.profileUrl || homepage} target="_blank" rel="noopener noreferrer">
            <ExternalLink className="h-4 w-4" /> {v.profileUrl ? "Open profile" : "Open platform"}
          </a>
          {v.registrationUrl ? (
            <a className="btn-secondary w-full" href={v.registrationUrl} target="_blank" rel="noopener noreferrer">
              <ExternalLink className="h-4 w-4" /> Open registration
            </a>
          ) : null}
          {v.reviewUrl ? (
            <>
              <a className="btn-secondary w-full" href={v.reviewUrl} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="h-4 w-4" /> Open review page
              </a>
              <CopyButton text={v.reviewUrl} label="Copy review link" className="btn-secondary w-full" />
            </>
          ) : null}
          {canWrite ? (
            <>
              <button className="btn-secondary w-full" disabled={pending || !l.reviewUrl} onClick={() => run(() => addListingToPages(l.id), "Added to review pages")}>
                <PanelsTopLeft className="h-4 w-4" /> Add to review pages
              </button>
              <a className="btn-secondary w-full" href="/requests?new=1">
                <Send className="h-4 w-4" /> Request a review
              </a>
              <button className="btn-secondary w-full" disabled={pending} onClick={() => run(() => createListingTask(l.id), "Task created")}>
                <ClipboardList className="h-4 w-4" /> Create task
              </button>
            </>
          ) : null}
        </div>
        {canWrite ? (
          <div className="card space-y-2 p-4">
            <h3 className="h-display text-[0.95rem]">Record a verification</h3>
            <p className="text-[0.78rem] text-muted">Open the profile, check the business name, address, phone and website, then record what you found.</p>
            <input className="input" placeholder="What did you check?" value={vnote} onChange={(e) => setVnote(e.target.value)} aria-label="Verification notes" />
            <div className="grid grid-cols-3 gap-1.5">
              <button className="btn-secondary btn-sm" disabled={pending} onClick={() => run(() => verifyListing(l.id, "verified", vnote), "Marked verified")}>
                <BadgeCheck className="h-3.5 w-3.5" /> Verified
              </button>
              <button className="btn-secondary btn-sm" disabled={pending} onClick={() => run(() => verifyListing(l.id, "mismatch", vnote), "Recorded mismatch")}>
                Mismatch
              </button>
              <button className="btn-secondary btn-sm" disabled={pending} onClick={() => run(() => verifyListing(l.id, "not_found", vnote), "Recorded not found")}>
                Not found
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
