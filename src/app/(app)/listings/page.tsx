import Link from "next/link";
import { Plus } from "lucide-react";
import { Badge, LinkOut, PageHeader, StatusBadge } from "@/components/ui";
import { getCtx } from "@/lib/server/auth";
import { db } from "@/lib/server/db";

export const metadata = { title: "Business Listings" };
const CATS: Record<string, string> = { agency_directory: "Agency directories", business_directory: "Business directories", review_platform: "Review platforms", social: "Social and professional", pakistan_directory: "Pakistan directories", knowledge: "Knowledge and data" };

export default async function ListingsPage({ searchParams }: { searchParams: Promise<{ status?: string; cat?: string; q?: string }> }) {
  const ctx = await getCtx();
  const sp = await searchParams;
  const all = await db.businessListing.findMany({ where: { workspaceId: ctx.workspace.id }, include: { platform: true }, orderBy: [{ priority: "asc" }, { platform: { name: "asc" } }] });
  const list = all.filter((l) => (!sp.status || l.status === sp.status) && (!sp.cat || l.platform.category === sp.cat) && (!sp.q || l.platform.name.toLowerCase().includes(sp.q.toLowerCase())));
  const by = (s: string) => all.filter((l) => l.status === s).length;
  const pct = all.length ? Math.round(all.reduce((a, l) => a + l.completion, 0) / all.length) : 0;
  return (
    <>
      <PageHeader eyebrow="Brand Authority" title="Business Listings" description="Every directory and profile, its status, verified links and review link. All URLs are editable." actions={<Link href="/directory" className="btn-primary"><Plus className="h-4 w-4" /> Add a platform</Link>} />
      <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-5">
        {[["Tracked", all.length], ["Active", by("active")], ["In progress", by("in_progress") + by("submitted") + by("awaiting_verification")], ["Need verification", all.filter((l) => l.verification === "verification_required").length], ["Completion", `${pct}%`]].map(([k, v]) => (
          <div key={k} className="card p-3">
            <p className="text-[0.7rem] text-muted uppercase">{k}</p>
            <p className="num text-[1.4rem] font-extrabold">{v}</p>
          </div>
        ))}
      </div>
      <form className="card mb-4 flex flex-wrap gap-2 p-3">
        <input name="q" defaultValue={sp.q} placeholder="Search platforms…" className="input min-w-[200px] flex-1" aria-label="Search platforms" />
        <select name="cat" defaultValue={sp.cat ?? ""} className="input !w-auto" aria-label="Category">
          <option value="">All categories</option>
          {Object.entries(CATS).map(([k, v]) => (
            <option key={k} value={k}>{v}</option>
          ))}
        </select>
        <select name="status" defaultValue={sp.status ?? ""} className="input !w-auto" aria-label="Status">
          <option value="">All statuses</option>
          {["not_started", "in_progress", "submitted", "awaiting_verification", "active", "needs_updating", "rejected", "not_eligible"].map((s) => (
            <option key={s} value={s}>{s.replace(/_/g, " ")}</option>
          ))}
        </select>
        <button className="btn-secondary">Filter</button>
      </form>
      <div className="card overflow-x-auto">
        <table className="table">
          <thead>
            <tr><th>Platform</th><th>Category</th><th>Status</th><th>Verification</th><th>Profile</th><th>Review link</th><th>Priority</th><th>Completion</th></tr>
          </thead>
          <tbody>
            {list.map((l) => (
              <tr key={l.id}>
                <td>
                  <Link href={`/listings/${l.id}`} className="font-semibold hover:text-blue">{l.platform.name}</Link>
                  {l.platform.supportsReviews ? <span className="ml-1.5"><Badge tone="amber">Reviews</Badge></span> : null}
                </td>
                <td className="text-muted">{CATS[l.platform.category] ?? l.platform.category}</td>
                <td><StatusBadge value={l.status} /></td>
                <td><StatusBadge value={l.verification} label={l.verification === "verification_required" ? "Verification Required" : undefined} /></td>
                <td><LinkOut href={l.profileUrl} /></td>
                <td>{l.reviewUrl ? <LinkOut href={l.reviewUrl}>Set</LinkOut> : <span className="text-faint">-</span>}</td>
                <td className="num">{l.priority}</td>
                <td>
                  <div className="flex items-center gap-2">
                    <div className="h-1.5 w-16 overflow-hidden rounded-full bg-elev"><div className="h-full bg-grad" style={{ width: `${l.completion}%` }} /></div>
                    <span className="num text-[0.75rem] text-muted">{l.completion}%</span>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
