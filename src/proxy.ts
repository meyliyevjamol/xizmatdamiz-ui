import { NextResponse, type NextRequest } from "next/server";
import { RENEW_AFTER_DAYS, SESSION_COOKIE, readSession, sessionCookieOptions, signSession } from "@/lib/session-token";

/**
 * 1) /kabinet without a session → /kirish.
 * 2) "Remember this device": a valid session older than a few days is re-issued for another
 *    year on any page visit, so people who come back never have to sign in again.
 */
export async function proxy(request: NextRequest) {
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const isCabinet = request.nextUrl.pathname.startsWith("/kabinet");
  if (!token) {
    if (!isCabinet) return NextResponse.next();
    const url = request.nextUrl.clone();
    url.pathname = "/kirish";
    url.searchParams.set("next", request.nextUrl.pathname);
    return NextResponse.redirect(url);
  }
  const res = NextResponse.next();
  const s = await readSession(token);
  if (s && Date.now() - s.issuedAt > RENEW_AFTER_DAYS * 86_400_000) {
    res.cookies.set(SESSION_COOKIE, await signSession(s.userId), sessionCookieOptions);
  }
  return res;
}

export const config = {
  // pages only — not API routes, build assets or static files
  matcher: ["/((?!api|_next/static|_next/image|hero/|favicon.ico|icon.svg|.*\.(?:png|jpg|jpeg|webp|svg|ico|mp3|woff2?)$).*)"],
};
