import { Shell } from "@/components/shell/Shell";
import { getCtx } from "@/lib/server/auth";
import { db } from "@/lib/server/db";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const ctx = await getCtx();
  const [memberships, unread] = await Promise.all([
    ctx.user.isSuperAdmin ? db.workspace.findMany({ where: { archivedAt: null }, select: { id: true, name: true }, orderBy: { createdAt: "asc" } }) : db.workspaceMember.findMany({ where: { userId: ctx.user.id, workspace: { archivedAt: null } }, select: { workspace: { select: { id: true, name: true } } } }).then((m) => m.map((x) => x.workspace)),
    db.notification.count({ where: { workspaceId: ctx.workspace.id, readAt: null, ...ctx.demo } }),
  ]);
  return (
    <Shell user={{ name: ctx.user.name, email: ctx.user.email }} workspace={ctx.workspace} workspaces={memberships} unread={unread} role={ctx.role}>
      {children}
    </Shell>
  );
}
