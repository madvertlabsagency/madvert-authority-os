import Link from "next/link";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { PageEditor } from "@/components/pages/PageEditor";
import { PageHeader } from "@/components/ui";
import { can } from "@/lib/roles";
import { getCtx } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { appUrl } from "@/lib/server/requests";

export default async function PageBuilder({ params }: { params: Promise<{ id: string }> }) {
  const ctx = await getCtx();
  const { id } = await params;
  const p = await db.reviewPage.findFirst({ where: { id, workspaceId: ctx.workspace.id }, include: { platforms: { orderBy: { position: "asc" } } } });
  if (!p) notFound();
  const url = `${appUrl()}/review/${p.slug}`;
  const qr = await QRCode.toDataURL(url, { margin: 1, width: 600, color: { dark: "#080D18", light: "#FFFFFF" } });
  return (
    <>
      <PageHeader eyebrow="Review Page Builder" title={p.name} actions={<Link href="/pages" className="btn-secondary">All pages</Link>} />
      <PageEditor
        id={p.id}
        publicUrl={url}
        qr={qr}
        canWrite={can(ctx.role, "records.write")}
        initial={{ name: p.name, slug: p.slug, template: p.template as "premium_gradient", headline: p.headline, subtext: p.subtext, logoUrl: p.logoUrl ?? "", brandColor: p.brandColor, accentColor: p.accentColor, thankYou: p.thankYou, utmCampaign: p.utmCampaign ?? "", askRating: p.askRating, allowWritten: p.allowWritten, allowVideo: p.allowVideo, allowAudio: p.allowAudio, showCopyTool: p.showCopyTool, published: p.published, platforms: p.platforms.map((x) => ({ platform: x.platform, label: x.label, url: x.url, enabled: x.enabled })) }}
      />
    </>
  );
}
