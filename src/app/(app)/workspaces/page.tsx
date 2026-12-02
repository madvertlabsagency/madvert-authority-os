import { WorkspaceManager } from "@/components/admin/WorkspaceManager";
import { PageHeader } from "@/components/ui";
import { can, rankOf } from "@/lib/roles";
import { getCtx } from "@/lib/server/auth";
import { db } from "@/lib/server/db";

export const metadata = { title: "Workspaces" };

export default async function WorkspacesPage() {
  const ctx = await getCtx();
  const ws = ctx.user.isSuperAdmin
    ? await db.workspace.findMany({ include: { _count: { select: { members: true } }, members: { where: { userId: ctx.user.id } } }, orderBy: { createdAt: "asc" } })
    : await db.workspace.findMany({ where: { members: { some: { userId: ctx.user.id } } }, include: { _count: { select: { members: true } }, members: { where: { userId: ctx.user.id } } }, orderBy: { createdAt: "asc" } });
  return (
    <>
      <PageHeader eyebrow="Management" title="Workspaces" description="Separate brands or clients, each with its own contacts, reviews, pages and settings. Data never crosses workspaces." />
      <WorkspaceManager current={ctx.workspace.id} canCreate={can(ctx.role, "workspace.manage")} list={ws.map((w) => ({ id: w.id, name: w.name, slug: w.slug, members: w._count.members, archived: !!w.archivedAt, canManage: ctx.user.isSuperAdmin || rankOf(w.members[0]?.role ?? "viewer") >= 80 }))} />
    </>
  );
}
