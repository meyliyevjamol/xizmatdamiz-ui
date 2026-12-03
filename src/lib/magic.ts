import "server-only";
import { randomBytes } from "crypto";
import { db } from "./db";
import { siteUrl } from "./queries";

/** One-time login link (bot buttons). Valid 3 days; after use or expiry it falls back to the normal login page. */
export async function magicUrl(userId: string, next: string) {
  const id = randomBytes(18).toString("base64url");
  await db.magicLink.create({ data: { id, userId, next: next.startsWith("/") ? next : "/kabinet", expiresAt: new Date(Date.now() + 3 * 86_400_000) } });
  return `${siteUrl()}/auth/tg-magic?token=${id}`;
}
