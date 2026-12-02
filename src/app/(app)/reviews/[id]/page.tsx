import Link from "next/link";
import { notFound } from "next/navigation";
import { PlatformBadge } from "@/components/PlatformBadge";
import { ReviewWorkbench } from "@/components/reviews/ReviewWorkbench";
import { DemoBadge, LinkOut, PageHeader, Section, Stars, StatusBadge } from "@/components/ui";
import { can } from "@/lib/roles";
import { getCtx } from "@/lib/server/auth";
import { db } from "@/lib/server/db";

export default async function ReviewPage({ params }: { params: Promise<{ id: string }> }) {
  const ctx = await getCtx();
  const { id } = await params;
  const r = await db.review.findFirst({ where: { id, workspaceId: ctx.workspace.id, deletedAt: null }, include: { contact: true, responses: { orderBy: { createdAt: "desc" } } } });
  if (!r) notFound();
  return (
    <>
      <PageHeader
        eyebrow="Review"
        title={r.reviewerName}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <PlatformBadge platform={r.platform} />
            <Stars value={r.rating ? Number(r.rating) : null} />
            <StatusBadge value={r.verification} label={r.verification === "unverified" ? "Manually recorded, unverified" : undefined} />
            <StatusBadge value={r.sentiment} />
            {r.isDemo ? <DemoBadge /> : null}
          </span>
        }
        actions={<Link href="/reviews" className="btn-secondary">All reviews</Link>}
      />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_400px]">
        <div className="space-y-5">
          <Section>
            {r.title ? <h2 className="h-display mb-2 text-[1.1rem]">{r.title}</h2> : null}
            <p className="text-[1rem] leading-relaxed whitespace-pre-line">{r.content || <span className="text-faint">Rating only, no text.</span>}</p>
            <dl className="mt-5 grid grid-cols-2 gap-3 border-t border-line pt-4 text-[0.82rem] sm:grid-cols-4">
              {[
                ["Published", r.publishedAt?.toLocaleDateString("en-GB") ?? "-"],
                ["Source", r.source],
                ["Company", r.companyName ?? "-"],
                ["Service", r.service ?? "-"],
              ].map(([k, v]) => (
                <div key={k}>
                  <dt className="text-[0.7rem] text-faint uppercase">{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
              <div>
                <dt className="text-[0.7rem] text-faint uppercase">Original</dt>
                <dd>
                  <LinkOut href={r.url} />
                </dd>
              </div>
              <div>
                <dt className="text-[0.7rem] text-faint uppercase">Customer</dt>
                <dd>{r.contact ? <Link href={`/contacts/${r.contact.id}`} className="text-blue">{r.contact.firstName} {r.contact.lastName}</Link> : "-"}</dd>
              </div>
            </dl>
          </Section>
        </div>
        <ReviewWorkbench
          id={r.id}
          flagged={r.flagged}
          verification={r.verification}
          assignee={r.assignee}
          notes={r.internalNotes}
          url={r.url}
          canWrite={can(ctx.role, "records.write")}
          responses={r.responses.map((x) => ({ id: x.id, body: x.body, status: x.status, author: x.author, createdAt: x.createdAt.toISOString() }))}
        />
      </div>
    </>
  );
}
