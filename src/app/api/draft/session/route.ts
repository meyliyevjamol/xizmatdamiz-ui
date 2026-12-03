import { createHash, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { createSession, getUser } from "@/lib/auth";
import { DRAFT_KEY_COOKIE, DRAFT_KEY_TTL_MS } from "@/lib/draft-login";

/**
 * Polled by the landing wizard after “Telegram’ga olish”. When the bot has claimed the draft,
 * the browser that created it (proved by the one-time key cookie) is signed in as that Telegram user.
 * The key works once and only for DRAFT_KEY_TTL_MS.
 */
export async function POST() {
  const jar = await cookies();
  const raw = jar.get(DRAFT_KEY_COOKIE)?.value;
  if (await getUser()) return Response.json({ status: "signed_in" });
  const m = raw?.match(/^([a-z0-9]{8})\.([A-Za-z0-9_-]{20,64})$/);
  if (!m) return Response.json({ status: "none" });
  const [, code, secret] = m;
  const draft = await db.guestDraft.findUnique({ where: { code } });
  const fresh = draft?.browserKeyAt && Date.now() - draft.browserKeyAt.getTime() < DRAFT_KEY_TTL_MS;
  const hash = Buffer.from(createHash("sha256").update(secret).digest("hex"));
  const ok = !!draft?.browserKey && fresh && draft.browserKey.length === hash.length && timingSafeEqual(Buffer.from(draft.browserKey), hash);
  if (!draft || !ok) {
    jar.delete({ name: DRAFT_KEY_COOKIE, path: "/api/draft" });
    return Response.json({ status: "none" });
  }
  if (!draft.claimedById) return Response.json({ status: "pending" });

  // one-time: burn the key before signing in
  const burned = await db.guestDraft.updateMany({ where: { id: draft.id, browserKey: draft.browserKey }, data: { browserKey: null, browserKeyAt: null } });
  jar.delete({ name: DRAFT_KEY_COOKIE, path: "/api/draft" });
  if (burned.count !== 1) return Response.json({ status: "none" });
  await createSession(draft.claimedById);
  return Response.json({ status: "signed_in", next: draft.weddingId ? `/kabinet/${draft.weddingId}/taklifnoma` : "/kabinet" });
}
