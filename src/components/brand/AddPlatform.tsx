"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { addCustomPlatform } from "@/app/actions/brand";
import { useToast } from "../client";

export function AddPlatform() {
  const router = useRouter();
  const toast = useToast();
  const [pending, start] = useTransition();
  const [v, setV] = useState({ name: "", homepage: "", category: "business_directory", supportsReviews: false, notes: "" });
  return (
    <form
      className="grid gap-3 sm:grid-cols-2"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const r = await addCustomPlatform(v);
          if (r.error) toast("error", r.error);
          else {
            toast("ok", "Platform added to your listings");
            router.push(`/listings/${r.id}`);
          }
        });
      }}
    >
      <label className="block"><span className="label">Platform name</span><input className="input" required value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} /></label>
      <label className="block"><span className="label">Official homepage</span><input className="input" type="url" required placeholder="https://" value={v.homepage} onChange={(e) => setV({ ...v, homepage: e.target.value })} /></label>
      <label className="block"><span className="label">Category</span>
        <select className="input" value={v.category} onChange={(e) => setV({ ...v, category: e.target.value })}>
          <option value="agency_directory">Agency directory</option><option value="business_directory">Business directory</option><option value="review_platform">Review platform</option><option value="social">Social / professional</option><option value="pakistan_directory">Pakistan directory</option><option value="knowledge">Knowledge / data</option>
        </select>
      </label>
      <label className="flex items-center gap-2 pt-6 text-[0.88rem]"><input type="checkbox" className="h-4 w-4 accent-[#00b4ff]" checked={v.supportsReviews} onChange={(e) => setV({ ...v, supportsReviews: e.target.checked })} /> Accepts customer reviews</label>
      <label className="block sm:col-span-2"><span className="label">Notes (eligibility, how reviews work)</span><textarea className="input" value={v.notes} onChange={(e) => setV({ ...v, notes: e.target.value })} /></label>
      <div className="sm:col-span-2"><button className="btn-primary" disabled={pending}>Add platform</button></div>
    </form>
  );
}
