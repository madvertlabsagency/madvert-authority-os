import Link from "next/link";
import { PlatformBadge } from "@/components/PlatformBadge";
import { ReviewWorkbench } from "@/components/reviews/ReviewWorkbench";
import { DemoBadge, Empty, PageHeader, Stars, StatusBadge } from "@/components/ui";
import { can } from "@/lib/roles";
import { getCtx } from "@/lib/server/auth";
import { db } from "@/lib/server/db";

export const metadata = { title: "Review Inbox" };

const TABS = [
  { key: "needs", label: "Needs reply", where: { responseStatus: { not: "responded" } } },
  { key: "flagged", label: "Flagged", where: { flagged: true } },
  { key: "negative", label: "Negative", where: { sentiment: "negative" } },
  { key: "unverified", label: "Unverified", where: { verification: "unverified" } },
  { key: "all", label: "All", where: {} },
] as const;

export default async function InboxPage({ searchParams }: { searchParams: Promise<{ tab?: string; id?: string; platform?: string }> }) {
  const ctx = await getCtx();
  const sp = await searchParams;
  const tab = TABS.find((t) => t.key === sp.tab) ?? TABS[0];
  const base = { workspaceId: ctx.workspace.id, deletedAt: null, ...ctx.demo, ...(sp.platform ? { platform: sp.platform } : {}) };
  const [items, counts] = await Promise.all([
    db.review.findMany({ where: { ...base, ...tab.where }, orderBy: [{ flagged: "desc" }, { publishedAt: { sort: "desc", nulls: "last" } }], take: 100 }),
    Promise.all(TABS.map((t) => db.review.count({ where: { ...base, ...t.where } }))),
  ]);
  const selectedId = sp.id ?? items[0]?.id;
  const sel = selectedId ? await db.review.findFirst({ where: { id: selectedId, workspaceId: ctx.workspace.id }, include: { responses: { orderBy: { createdAt: "desc" } } } }) : null;
  const q = (o: Record<string, string>) => `/inbox?${new URLSearchParams({ tab: tab.key, ...(sp.platform ? { platform: sp.platform } : {}), ...o })}`;

  return (
    <>
      <PageHeader eyebrow="Reputation" title="Review Inbox" description="Every review in one queue. Reply, flag, assign and verify." />
      <nav className="mb-4 flex flex-wrap gap-1.5">
        {TABS.map((t, i) => (
          <Link key={t.key} href={`/inbox?tab=${t.key}`} className={`chip px-3 py-1 text-[0.78rem] ${t.key === tab.key ? "border-blue/50 bg-blue/15 text-fg" : "border-line-strong bg-elev text-muted"}`}>
            {t.label} <span className="text-faint">{counts[i]}</span>
          </Link>
        ))}
      </nav>
      {items.length === 0 ? (
        <Empty title="Inbox zero" description="No reviews in this view." />
      ) : (
        <div className="grid gap-5 lg:grid-cols-[380px_minmax(0,1fr)]">
          <ul className="card max-h-[75vh] divide-y divide-line overflow-y-auto">
            {items.map((r) => (
              <li key={r.id}>
                <Link href={q({ id: r.id })} className={`block px-4 py-3 transition ${r.id === selectedId ? "bg-elev" : "hover:bg-elev/50"}`}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-[0.86rem] font-semibold">{r.reviewerName}</span>
                    <Stars value={r.rating ? Number(r.rating) : null} size={11} />
                  </div>
                  <p className="mt-0.5 line-clamp-2 text-[0.8rem] text-muted">{r.content}</p>
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    <PlatformBadge platform={r.platform} />
                    {r.flagged ? <StatusBadge value="error" label="Flagged" /> : null}
                    <StatusBadge value={r.responseStatus} />
                    {r.isDemo ? <DemoBadge /> : null}
                  </div>
                </Link>
              </li>
            ))}
          </ul>
          {sel ? (
            <div className="space-y-4">
              <div className="card p-5">
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <h2 className="h-display text-[1.1rem]">{sel.reviewerName}</h2>
                  <PlatformBadge platform={sel.platform} />
                  <Stars value={sel.rating ? Number(sel.rating) : null} />
                  <StatusBadge value={sel.verification} />
                  <Link href={`/reviews/${sel.id}`} className="ml-auto text-[0.8rem] text-blue">Open full record</Link>
                </div>
                <p className="leading-relaxed whitespace-pre-line">{sel.content}</p>
              </div>
              <ReviewWorkbench
                key={sel.id}
                id={sel.id}
                flagged={sel.flagged}
                verification={sel.verification}
                assignee={sel.assignee}
                notes={sel.internalNotes}
                url={sel.url}
                canWrite={can(ctx.role, "records.write")}
                responses={sel.responses.map((x) => ({ id: x.id, body: x.body, status: x.status, author: x.author, createdAt: x.createdAt.toISOString() }))}
              />
            </div>
          ) : null}
        </div>
      )}
    </>
  );
}
