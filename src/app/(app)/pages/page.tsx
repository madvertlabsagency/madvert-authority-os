import Link from "next/link";
import { NewPageButton } from "@/components/pages/PageEditor";
import { PageHeader, StatusBadge } from "@/components/ui";
import { TEMPLATE_INFO } from "@/lib/defaults";
import { can } from "@/lib/roles";
import { getCtx } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { appUrl } from "@/lib/server/requests";

export const metadata = { title: "Review Collection Pages" };

export default async function PagesPage() {
  const ctx = await getCtx();
  const pages = await db.reviewPage.findMany({ where: { workspaceId: ctx.workspace.id }, include: { platforms: true, _count: { select: { requests: true } } }, orderBy: { createdAt: "asc" } });
  return (
    <>
      <PageHeader eyebrow="Reputation" title="Review Collection Pages" description="Branded pages customers open from their personal link or a QR code." actions={can(ctx.role, "records.write") ? <NewPageButton /> : null} />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {pages.map((p) => (
          <Link key={p.id} href={`/pages/${p.id}`} className="grad-border block p-5 transition hover:-translate-y-0.5">
            <div className="flex items-start justify-between gap-2">
              <h2 className="h-display text-[1.05rem]">{p.name}</h2>
              <StatusBadge value={p.published ? "active" : "draft"} label={p.published ? "Published" : "Draft"} />
            </div>
            <p className="mt-1 font-mono text-[0.76rem] text-muted">{appUrl().replace(/^https?:\/\//, "")}/review/{p.slug}</p>
            <p className="mt-3 text-[0.84rem]">{p.headline}</p>
            <p className="mt-3 text-[0.75rem] text-faint">
              {TEMPLATE_INFO[p.template as keyof typeof TEMPLATE_INFO]?.name ?? p.template} · {p.platforms.filter((x) => x.enabled && x.url).length} live destinations · {p._count.requests} personal links
            </p>
          </Link>
        ))}
      </div>
    </>
  );
}
