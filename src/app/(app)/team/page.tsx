import { TeamManager } from "@/components/admin/TeamManager";
import { PageHeader } from "@/components/ui";
import { can } from "@/lib/roles";
import { getCtx } from "@/lib/server/auth";
import { db } from "@/lib/server/db";

export const metadata = { title: "Team" };

export default async function TeamPage() {
  const ctx = await getCtx();
  const ms = await db.workspaceMember.findMany({ where: { workspaceId: ctx.workspace.id }, include: { user: true }, orderBy: { invitedAt: "asc" } });
  return (
    <>
      <PageHeader eyebrow="Management" title="Team & Roles" description="Who can access this workspace and what they can do." />
      <TeamManager canManage={can(ctx.role, "workspace.manage")} members={ms.map((m) => ({ id: m.id, name: m.user.name, email: m.user.email, role: m.role, title: m.title, lastLoginAt: m.user.lastLoginAt?.toISOString() ?? null, self: m.userId === ctx.user.id }))} />
    </>
  );
}
