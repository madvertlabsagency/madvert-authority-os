import { getCtx } from "@/lib/server/auth";
import { db } from "@/lib/server/db";

/** Global search for the command palette: contacts, reviews, companies, listings, testimonials. */
export async function GET(req: Request) {
  const ctx = await getCtx();
  const q = (new URL(req.url).searchParams.get("q") ?? "").trim().slice(0, 80);
  if (q.length < 2) return Response.json([]);
  const ci = { contains: q, mode: "insensitive" as const };
  const W = { workspaceId: ctx.workspace.id, ...ctx.demo };
  const [contacts, reviews, companies, listings, testimonials] = await Promise.all([
    db.contact.findMany({ where: { ...W, deletedAt: null, OR: [{ firstName: ci }, { lastName: ci }, { email: ci }, { phone: ci }] }, take: 6 }),
    db.review.findMany({ where: { ...W, deletedAt: null, OR: [{ reviewerName: ci }, { content: ci }] }, take: 5 }),
    db.company.findMany({ where: { ...W, deletedAt: null, name: ci }, take: 4 }),
    db.businessListing.findMany({ where: { workspaceId: ctx.workspace.id, platform: { name: ci } }, include: { platform: true }, take: 4 }),
    db.testimonial.findMany({ where: { ...W, OR: [{ name: ci }, { body: ci }] }, take: 4 }),
  ]);
  return Response.json([
    ...contacts.map((c) => ({ href: `/contacts/${c.id}`, label: `${c.firstName} ${c.lastName ?? ""}`.trim(), group: "Contact" })),
    ...reviews.map((r) => ({ href: `/reviews/${r.id}`, label: `${r.reviewerName}: ${(r.content ?? "").slice(0, 40)}`, group: "Review" })),
    ...companies.map((c) => ({ href: `/companies?q=${encodeURIComponent(c.name)}`, label: c.name, group: "Company" })),
    ...listings.map((l) => ({ href: `/listings/${l.id}`, label: l.platform.name, group: "Listing" })),
    ...testimonials.map((t) => ({ href: `/testimonials/${t.id}`, label: t.name, group: "Testimonial" })),
  ]);
}
