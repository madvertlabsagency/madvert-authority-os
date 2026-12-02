import { NextResponse, type NextRequest } from "next/server";
import { decrypt, SESSION_COOKIE } from "@/lib/session";

/** Optimistic auth gate (cookie only). Pages, actions and API routes re-check through getCtx(). */
const PUBLIC = [/^\/login$/, /^\/forgot$/, /^\/reset\//, /^\/r\//, /^\/review\//, /^\/api\/public\//, /^\/api\/cron\//, /^\/api\/webhooks\//, /^\/w\//, /^\/unsubscribe\//];

export default async function proxy(req: NextRequest) {
  const path = req.nextUrl.pathname;
  if (PUBLIC.some((r) => r.test(path))) return NextResponse.next();
  const session = await decrypt(req.cookies.get(SESSION_COOKIE)?.value);
  if (!session?.userId) {
    if (path.startsWith("/api/")) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const url = new URL("/login", req.nextUrl);
    if (path !== "/") url.searchParams.set("next", path);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico|brand/|platforms/).*)"] };
