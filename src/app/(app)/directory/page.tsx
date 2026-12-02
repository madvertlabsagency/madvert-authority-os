import Link from "next/link";
import { AddPlatform } from "@/components/brand/AddPlatform";
import { Badge, LinkOut, Notice, PageHeader, Section } from "@/components/ui";
import { getCtx } from "@/lib/server/auth";
import { db } from "@/lib/server/db";

export const metadata = { title: "Directory Opportunities" };

export default async function DirectoryPage() {
  const ctx = await getCtx();
  const listings = await db.businessListing.findMany({ where: { workspaceId: ctx.workspace.id, status: { in: ["not_started", "needs_updating"] } }, include: { platform: true }, orderBy: [{ priority: "asc" }] });
  return (
    <>
      <PageHeader eyebrow="Brand Authority" title="Directory Opportunities" description="Platforms where you are not listed yet, best first. Quality and relevance over quantity." />
      <div className="mb-5">
        <Notice tone="amber">Eligibility for Pakistan-based businesses differs by platform. Entries marked &ldquo;Verification Required&rdquo; must be checked on the platform before you register. Nothing is submitted automatically.</Notice>
      </div>
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {listings.map((l) => (
          <Link key={l.id} href={`/listings/${l.id}`} className="card block p-4 transition hover:-translate-y-0.5 hover:border-blue/40">
            <div className="flex items-start justify-between gap-2">
              <h3 className="h-display text-[0.98rem]">{l.platform.name}</h3>
              <Badge tone={l.priority <= 2 ? "blue" : "gray"}>P{l.priority}</Badge>
            </div>
            <p className="mt-1 text-[0.78rem] text-muted">{l.platform.countryEligibility}</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {l.platform.supportsReviews ? <Badge tone="amber">Reviews</Badge> : null}
              <Badge>{l.platform.pricing ?? "unknown"}</Badge>
              <Badge>{l.platform.category.replace(/_/g, " ")}</Badge>
            </div>
            <p className="mt-2 text-[0.78rem]">{l.platform.homepage ? <LinkOut href={l.platform.homepage} /> : <span className="text-amber">Official URL to be verified</span>}</p>
          </Link>
        ))}
      </div>
      <Section title="Add another platform" description="Found a relevant directory? Add it here; it becomes a listing you can track." className="mt-6">
        <AddPlatform />
      </Section>
    </>
  );
}
