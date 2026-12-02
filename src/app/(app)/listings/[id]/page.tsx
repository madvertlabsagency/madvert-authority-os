import Link from "next/link";
import { notFound } from "next/navigation";
import { ListingEditor } from "@/components/brand/ListingEditor";
import { LinkOut, Notice, PageHeader, Section, StatusBadge } from "@/components/ui";
import { can } from "@/lib/roles";
import { getCtx } from "@/lib/server/auth";
import { db } from "@/lib/server/db";

export default async function ListingPage({ params }: { params: Promise<{ id: string }> }) {
  const ctx = await getCtx();
  const { id } = await params;
  const l = await db.businessListing.findFirst({ where: { id, workspaceId: ctx.workspace.id }, include: { platform: true, verifications: { orderBy: { createdAt: "desc" }, take: 10 } } });
  if (!l) notFound();
  const p = l.platform;
  return (
    <>
      <PageHeader eyebrow="Business Listing" title={p.name} description={<span className="flex gap-2"><StatusBadge value={l.status} /><StatusBadge value={l.verification} /></span>} actions={<Link href="/listings" className="btn-secondary">All listings</Link>} />
      {l.verification !== "verified" ? <div className="mb-4"><Notice tone="amber">Verification Required. Do not share these links with customers until you have opened the profile and confirmed it belongs to {ctx.workspace.name}.</Notice></div> : null}
      <Section title="About this platform" className="mb-5">
        <dl className="grid gap-3 text-[0.84rem] sm:grid-cols-2 lg:grid-cols-4">
          {[["Homepage", <LinkOut key="h" href={p.homepage || null} />], ["Country eligibility", p.countryEligibility ?? "Verification Required"], ["Pricing", p.pricing ?? "-"], ["Verification", p.verification ?? "-"], ["Supports reviews", p.supportsReviews ? "Yes" : "No"], ["Business info", p.supportsBusinessInfo ? "Yes" : "No"], ["Source", p.source ?? "-"], ["Last verified", l.lastVerifiedAt?.toLocaleDateString("en-GB") ?? "Never"]].map(([k, v]) => (
            <div key={String(k)}><dt className="text-[0.7rem] text-faint uppercase">{k}</dt><dd>{v}</dd></div>
          ))}
        </dl>
        {p.reviewMechanism ? <p className="mt-3 text-[0.84rem] text-muted"><strong className="text-fg">How reviews work:</strong> {p.reviewMechanism}</p> : null}
        {p.notes ? <p className="mt-1 text-[0.84rem] text-muted">{p.notes}</p> : null}
      </Section>
      <ListingEditor l={{ id: l.id, status: l.status, verification: l.verification, profileUrl: l.profileUrl, reviewUrl: l.reviewUrl, publicReviewsUrl: l.publicReviewsUrl, registrationUrl: l.registrationUrl, priority: l.priority, completion: l.completion, reviewCount: l.reviewCount, rating: l.rating?.toString() ?? null, notes: l.notes }} homepage={p.homepage} canWrite={can(ctx.role, "records.write")} />
      {l.verifications.length ? (
        <Section title="Verification history" className="mt-5">
          <ul className="space-y-1.5 text-[0.84rem]">
            {l.verifications.map((v) => (
              <li key={v.id}><StatusBadge value={v.result === "verified" ? "verified" : "error"} label={v.result.replace("_", " ")} /> <span className="text-muted">by {v.checkedBy} on {v.createdAt.toLocaleDateString("en-GB")}</span> {v.notes}</li>
            ))}
          </ul>
        </Section>
      ) : null}
    </>
  );
}
