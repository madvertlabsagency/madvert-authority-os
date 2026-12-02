import { NotificationList } from "@/components/NotificationList";
import { PageHeader } from "@/components/ui";
import { getCtx } from "@/lib/server/auth";
import { db } from "@/lib/server/db";

export const metadata = { title: "Notifications" };

export default async function NotificationsPage() {
  const ctx = await getCtx();
  const items = await db.notification.findMany({ where: { workspaceId: ctx.workspace.id, ...ctx.demo }, orderBy: { createdAt: "desc" }, take: 200 });
  return (
    <>
      <PageHeader eyebrow="Overview" title="Notifications" description="New reviews, feedback needing attention, testimonials, failures and reports." />
      <NotificationList items={items.map((n) => ({ id: n.id, title: n.title, body: n.body, href: n.href, type: n.type, readAt: n.readAt?.toISOString() ?? null, createdAt: n.createdAt.toISOString(), isDemo: n.isDemo }))} />
    </>
  );
}
