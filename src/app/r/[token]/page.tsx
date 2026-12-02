import type { Metadata } from "next";
import { Portal } from "@/components/portal/Portal";
import { db } from "@/lib/server/db";
import { recordEvent, resolveToken } from "@/lib/server/portal";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Share your experience", robots: { index: false, follow: false } };

export default async function PersonalReviewPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const r = await resolveToken(token);
  if (!r || r.expired)
    return (
      <main className="grid min-h-dvh place-items-center bg-[#060a14] px-6 text-center text-white">
        <div>
          <h1 className="text-2xl font-bold">This link is no longer active</h1>
          <p className="mt-2 text-slate-400">Please ask the team for a new link. Thank you for your time.</p>
        </div>
      </main>
    );
  if (!r.req.openedAt) await recordEvent(r.req.workspaceId, r.req.id, "opened");
  const ws = await db.workspace.findUnique({ where: { id: r.req.workspaceId } });
  return (
    <Portal
      token={token}
      pageId={r.page.id}
      brand={ws?.name ?? "Our team"}
      logoUrl={r.page.logoUrl ?? ws?.logoUrl ?? null}
      template={r.page.template}
      brandColor={r.page.brandColor}
      accentColor={r.page.accentColor}
      headline={r.page.headline}
      subtext={r.page.subtext}
      firstName={r.firstName}
      service={r.service}
      askRating={r.page.askRating}
      allowWritten={r.page.allowWritten}
      allowVideo={r.page.allowVideo}
      allowAudio={r.page.allowAudio}
      showCopyTool={r.page.showCopyTool}
      thankYou={r.page.thankYou}
      platforms={r.page.platforms.filter((x) => x.url).map((x) => ({ id: x.id, platform: x.platform, label: x.label, url: x.url }))}
    />
  );
}
