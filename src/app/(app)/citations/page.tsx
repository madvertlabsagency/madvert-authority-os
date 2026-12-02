import Link from "next/link";
import { Badge, LinkOut, Notice, PageHeader, Section } from "@/components/ui";
import { getCtx } from "@/lib/server/auth";
import { db } from "@/lib/server/db";

export const metadata = { title: "Citations" };

/**
 * NAP consistency: compares the name, address, phone and website recorded for each verified listing
 * (from its latest verification notes and listing URL) against the master brand profile.
 */
export default async function CitationsPage() {
  const ctx = await getCtx();
  const [b, listings] = await Promise.all([
    db.businessProfile.findUnique({ where: { workspaceId: ctx.workspace.id } }),
    db.businessListing.findMany({ where: { workspaceId: ctx.workspace.id, OR: [{ status: "active" }, { profileUrl: { not: null } }] }, include: { platform: true, verifications: { orderBy: { createdAt: "desc" }, take: 1 } } }),
  ]);
  const site = (b?.website ?? "").replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");
  return (
    <>
      <PageHeader eyebrow="Brand Authority" title="Citations" description="Your name, address, phone and website must match everywhere. This view lists every profile that cites the business and its verification state." />
      <Section title="Master NAP (from Brand Profile)" className="mb-5" actions={<Link href="/brand" className="text-[0.8rem] text-blue">Edit</Link>}>
        <dl className="grid gap-3 text-[0.86rem] sm:grid-cols-4">
          <div><dt className="text-[0.7rem] text-faint uppercase">Name</dt><dd>{b?.companyName}</dd></div>
          <div><dt className="text-[0.7rem] text-faint uppercase">Address</dt><dd>{[b?.address, b?.city, b?.postalCode, b?.country].filter(Boolean).join(", ") || "-"}</dd></div>
          <div><dt className="text-[0.7rem] text-faint uppercase">Phone</dt><dd>{b?.phone || "-"}</dd></div>
          <div><dt className="text-[0.7rem] text-faint uppercase">Website</dt><dd>{b?.website || "-"}</dd></div>
        </dl>
      </Section>
      <Notice tone="blue">Checks are recorded by a person: open each profile, compare it with the master NAP, then record &ldquo;Verified&rdquo; or &ldquo;Mismatch&rdquo; on the listing. Mismatches stay here until fixed.</Notice>
      <div className="card mt-4 overflow-x-auto">
        <table className="table">
          <thead><tr><th>Platform</th><th>Profile</th><th>Last check</th><th>Result</th><th>Notes</th></tr></thead>
          <tbody>
            {listings.map((l) => {
              const v = l.verifications[0];
              return (
                <tr key={l.id}>
                  <td><Link href={`/listings/${l.id}`} className="font-semibold hover:text-blue">{l.platform.name}</Link></td>
                  <td><LinkOut href={l.profileUrl} /></td>
                  <td className="text-muted">{v?.createdAt.toLocaleDateString("en-GB") ?? "Never"}</td>
                  <td>{v ? <Badge tone={v.result === "verified" ? "green" : "red"}>{v.result === "verified" ? "Consistent" : v.result.replace("_", " ")}</Badge> : <Badge tone="amber">Not checked</Badge>}</td>
                  <td className="max-w-[320px] text-muted">{v?.notes || (l.profileUrl && site && !l.profileUrl.includes(site) ? "Compare website field on profile" : "")}</td>
                </tr>
              );
            })}
            {!listings.length ? <tr><td colSpan={5} className="py-10 text-center text-muted">No active listings yet.</td></tr> : null}
          </tbody>
        </table>
      </div>
    </>
  );
}
