import { headers } from "next/headers";
import { db } from "@/lib/server/db";
import { resolveToken } from "@/lib/server/portal";
import { rateLimit } from "@/lib/server/rate-limit";

export const clientIp = async () => (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "local";

/** Identifies the portal (personal token or public page) and applies rate limits. */
export async function portalContext(body: { token?: string; pageId?: string }) {
  const ip = await clientIp();
  if (!(await rateLimit(`portal:${ip}`, 60, 600))) return { error: "Too many requests. Please try again in a few minutes.", status: 429 } as const;
  if (body.token) {
    const r = await resolveToken(body.token);
    if (!r || r.expired) return { error: "This review link is no longer valid.", status: 404 } as const;
    return { workspaceId: r.req.workspaceId, requestId: r.req.id, contactId: r.req.contactId, pageId: r.page.id, name: `${r.req.contact.firstName} ${r.req.contact.lastName ?? ""}`.trim(), company: null as string | null } as const;
  }
  if (body.pageId) {
    const page = await db.reviewPage.findFirst({ where: { id: body.pageId, published: true } });
    if (!page) return { error: "This page is not available.", status: 404 } as const;
    return { workspaceId: page.workspaceId, requestId: null, contactId: null, pageId: page.id, name: null, company: null } as const;
  }
  return { error: "Missing link.", status: 400 } as const;
}
