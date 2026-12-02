"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { setTestimonial } from "@/app/actions/testimonials";
import { useToast } from "./client";

export function TestimonialActions({ id, status, featured }: { id: string; status: string; featured: boolean }) {
  const router = useRouter();
  const toast = useToast();
  const [pending, start] = useTransition();
  const go = (d: Parameters<typeof setTestimonial>[1], ok: string) =>
    start(async () => {
      const r = await setTestimonial(id, d);
      if (r.error) toast("error", r.error);
      else {
        toast("ok", ok);
        router.refresh();
      }
    });
  return (
    <div className="flex flex-wrap gap-2">
      <button className="btn-primary btn-sm" disabled={pending || status === "approved"} onClick={() => go({ status: "approved" }, "Approved for publication")}>Approve</button>
      <button className="btn-secondary btn-sm" disabled={pending || status === "rejected"} onClick={() => go({ status: "rejected" }, "Rejected")}>Reject</button>
      <button className="btn-secondary btn-sm" disabled={pending} onClick={() => go({ featured: !featured }, featured ? "Unfeatured" : "Featured")}>{featured ? "Unfeature" : "Feature"}</button>
    </div>
  );
}
