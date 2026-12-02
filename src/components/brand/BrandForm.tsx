"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { saveBrandProfile } from "@/app/actions/brand";
import { CopyButton, useToast } from "../client";

type Desc = { label: string; limit: number; text: string };
export function BrandForm({ initial, schema, canWrite }: { initial: Record<string, string>; schema: string; canWrite: boolean }) {
  const router = useRouter();
  const toast = useToast();
  const [pending, start] = useTransition();
  const [v, setV] = useState(initial);
  const [descs, setDescs] = useState<Desc[]>(JSON.parse(initial.descriptions || "[]"));
  const field = (k: string, label: string, opts: { area?: boolean; full?: boolean; hint?: string } = {}) => (
    <label className={`block ${opts.full || opts.area ? "sm:col-span-2" : ""}`}>
      <span className="label flex items-center justify-between">
        {label}
        {v[k] ? <CopyButton text={v[k]} label="" className="btn-ghost btn-sm !px-1.5 !py-0.5" /> : null}
      </span>
      {opts.area ? <textarea className="input min-h-[90px]" value={v[k] ?? ""} onChange={(e) => setV({ ...v, [k]: e.target.value })} disabled={!canWrite} /> : <input className="input" value={v[k] ?? ""} onChange={(e) => setV({ ...v, [k]: e.target.value })} disabled={!canWrite} />}
      {opts.hint ? <span className="mt-1 block text-[0.72rem] text-faint">{opts.hint}</span> : null}
    </label>
  );
  const fullProfile = [`${v.companyName}${v.tagline ? ` | ${v.tagline}` : ""}`, v.shortDescription, v.description, `Website: ${v.website}`, `Email: ${v.email}`, `Phone: ${v.phone}`, `Address: ${[v.address, v.city, v.postalCode, v.country].filter(Boolean).join(", ")}`, `Services: ${v.services?.replace(/\n/g, ", ")}`].filter(Boolean).join("\n");
  return (
    <div className="space-y-5">
      <div className="card grid gap-4 p-5 sm:grid-cols-2">
        {field("companyName", "Company name")}
        {field("legalName", "Legal business name")}
        {field("tagline", "Tagline", { full: true })}
        {field("shortDescription", "Short description", { full: true, hint: `${(v.shortDescription ?? "").length} characters` })}
        {field("description", "Business description", { area: true, hint: `${(v.description ?? "").length} characters` })}
        {field("website", "Website")}
        {field("email", "Business email")}
        {field("phone", "Phone")}
        {field("hours", "Business hours")}
        {field("address", "Street address", { full: true })}
        {field("city", "City")}
        {field("postalCode", "Postal code")}
        {field("country", "Country")}
        {field("foundingYear", "Founding year")}
        {field("founderName", "Founder")}
        {field("founderTitle", "Founder title")}
        {field("logoUrl", "Logo URL")}
        {field("brandColors", "Brand colours (comma separated)")}
        {field("services", "Services (one per line)", { area: true })}
        {field("serviceCategories", "Service categories (one per line)", { area: true })}
        {field("industries", "Industries served (one per line)", { area: true })}
        {field("markets", "Geographic markets (one per line)", { area: true })}
        {field("certifications", "Certifications (only real ones)", { area: true })}
        {field("awards", "Awards (only real ones)", { area: true })}
        {field("socialProfiles", "Profiles: Platform | URL | verified", { area: true, hint: "One per line, e.g. LinkedIn | https://… | verified" })}
      </div>

      <div className="card p-5">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="h-display text-[1rem]">Directory descriptions</h3>
          {canWrite ? <button className="btn-secondary btn-sm" onClick={() => setDescs([...descs, { label: "New description", limit: 250, text: "" }])}>Add</button> : null}
        </div>
        <div className="space-y-3">
          {descs.map((d, i) => (
            <div key={i} className="rounded-xl border border-line p-3">
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <input className="input !w-auto flex-1" value={d.label} onChange={(e) => setDescs(descs.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} aria-label="Label" disabled={!canWrite} />
                <input className="input !w-24" type="number" value={d.limit} onChange={(e) => setDescs(descs.map((x, j) => (j === i ? { ...x, limit: Number(e.target.value) } : x)))} aria-label="Character limit" disabled={!canWrite} />
                <CopyButton text={d.text} />
              </div>
              <textarea className="input min-h-[80px]" value={d.text} onChange={(e) => setDescs(descs.map((x, j) => (j === i ? { ...x, text: e.target.value } : x)))} disabled={!canWrite} aria-label={d.label} />
              <p className={`mt-1 text-right text-[0.72rem] ${d.text.length > d.limit ? "text-red" : "text-faint"}`}>{d.text.length} / {d.limit}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap justify-end gap-2">
        <CopyButton text={fullProfile} label="Copy complete profile" />
        <CopyButton text={schema} label="Copy Organization schema (JSON-LD)" />
        {canWrite ? (
          <button className="btn-primary" disabled={pending} onClick={() => start(async () => { const r = await saveBrandProfile({ ...v, descriptions: JSON.stringify(descs) }); if (r.error) toast("error", r.error); else { toast("ok", "Brand profile saved"); router.refresh(); } })}>
            Save brand profile
          </button>
        ) : null}
      </div>
    </div>
  );
}
