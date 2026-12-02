import { WidgetBuilder } from "@/components/widgets/WidgetBuilder";
import { PageHeader } from "@/components/ui";
import { can } from "@/lib/roles";
import { getCtx } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { appUrl } from "@/lib/server/requests";

export const metadata = { title: "Review Widgets" };

export default async function WidgetsPage() {
  const ctx = await getCtx();
  const widgets = await db.widget.findMany({ where: { workspaceId: ctx.workspace.id, ...ctx.demo }, orderBy: { createdAt: "asc" } });
  return (
    <>
      <PageHeader eyebrow="Reputation" title="Review Widgets" description="Embed testimonials and your verified rating on any website." />
      <WidgetBuilder widgets={widgets.map((w) => ({ id: w.id, name: w.name, type: w.type, theme: w.theme, platforms: w.platforms, minRating: w.minRating, maxItems: w.maxItems, publicKey: w.publicKey, isDemo: w.isDemo }))} base={appUrl()} canWrite={can(ctx.role, "records.write")} />
    </>
  );
}
