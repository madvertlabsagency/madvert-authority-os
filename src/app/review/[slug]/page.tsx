import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Portal } from "@/components/portal/Portal";
import { db } from "@/lib/server/db";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Share your experience", robots: { index: false, follow: false } };

/** Public, non-personal review page: reputation.madvertlabs.com/review/<slug>. Add ?preview=1 to view as admin without tracking. */
export default async function PublicReviewPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ preview?: string }> }) {
  const { slug } = await params;
  const preview = (await searchParams).preview === "1";
  const page = await db.reviewPage.findFirst({ where: { slug, ...(preview ? {} : { published: true }) }, include: { platforms: { where: { enabled: true }, orderBy: { position: "asc" } } }, orderBy: { createdAt: "asc" } });
  if (!page) notFound();
  const ws = await db.workspace.findUnique({ where: { id: page.workspaceId } });
  return (
    <Portal
      pageId={page.id}
      preview={preview}
      brand={ws?.name ?? "Our team"}
      logoUrl={page.logoUrl ?? ws?.logoUrl ?? null}
      template={page.template}
      brandColor={page.brandColor}
      accentColor={page.accentColor}
      headline={page.headline}
      subtext={page.subtext}
      askRating={page.askRating}
      allowWritten={page.allowWritten}
      allowVideo={page.allowVideo}
      allowAudio={page.allowAudio}
      showCopyTool={page.showCopyTool}
      thankYou={page.thankYou}
      platforms={page.platforms.filter((x) => x.url).map((x) => ({ id: x.id, platform: x.platform, label: x.label, url: x.url }))}
    />
  );
}
