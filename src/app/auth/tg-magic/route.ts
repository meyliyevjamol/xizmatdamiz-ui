import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { createSession, getUser } from "@/lib/auth";

/** GET /auth/tg-magic?token=… — one-time passwordless login from a bot button. */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const token = url.searchParams.get("token") ?? "";
  const base = process.env.PUBLIC_URL ?? url.origin;
  const link = token ? await db.magicLink.findUnique({ where: { id: token } }) : null;
  const next = link?.next ?? "/kabinet";
  if (link && !link.usedAt && link.expiresAt > new Date()) {
    const used = await db.magicLink.updateMany({ where: { id: token, usedAt: null }, data: { usedAt: new Date() } });
    if (used.count === 1) {
      await createSession(link.userId);
      return NextResponse.redirect(new URL(next, base));
    }
  }
  // Already used / expired: if the browser is already signed in as that user, just continue.
  const me = await getUser();
  if (me && link && me.id === link.userId) return NextResponse.redirect(new URL(next, base));
  const login = new URL("/kirish", base);
  login.searchParams.set("next", next);
  login.searchParams.set("eskirgan", "1");
  return NextResponse.redirect(login);
}
