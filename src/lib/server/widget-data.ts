import "server-only";
import { db } from "./db";

/**
 * Content a public widget may show:
 *  - testimonials approved by the team AND with the customer's permission to publish on a website;
 *  - an aggregate rating summary from verified reviews (counts only, attributed to their platforms).
 * Third-party review text is not republished.
 */
export async function widgetData(publicKey: string) {
  const w = await db.widget.findUnique({ where: { publicKey } });
  if (!w) return null;
  const ws = await db.workspace.findUnique({ where: { id: w.workspaceId } });
  const demo = ws?.demoMode ? {} : { isDemo: false };
  const testimonials = await db.testimonial.findMany({
    where: { workspaceId: w.workspaceId, status: "approved", ...demo, consents: { some: { scope: "website", granted: true } }, ...(w.type === "video_wall" ? { type: "video" } : {}) },
    include: { files: true },
    orderBy: [{ featured: "desc" }, { createdAt: "desc" }],
    take: w.maxItems,
  });
  const reviews = await db.review.findMany({ where: { workspaceId: w.workspaceId, deletedAt: null, verification: { in: ["verified", "synced"] }, ...demo, ...(w.platforms.length ? { platform: { in: w.platforms } } : {}) }, select: { rating: true, platform: true } });
  const rated = reviews.filter((r) => r.rating != null);
  const avg = rated.length ? rated.reduce((a, r) => a + Number(r.rating), 0) / rated.length : null;
  const platforms = [...new Set(reviews.map((r) => r.platform))];
  return { w, brand: ws?.name ?? "", testimonials, summary: { avg, count: reviews.length, platforms } };
}
