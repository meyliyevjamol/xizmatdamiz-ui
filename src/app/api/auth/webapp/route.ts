import { db } from "@/lib/db";
import { createSession } from "@/lib/auth";
import { ensureUser } from "@/lib/bot/core";
import { safeNext, verifyInitData } from "@/lib/telegram-webapp";

/** Mini App entry: Telegram-signed initData → session cookie. Returns where to go next. */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { initData?: string; next?: string } | null;
  const v = verifyInitData(body?.initData);
  if (!v) return Response.json({ error: "Telegram ma’lumotlari tasdiqlanmadi" }, { status: 401 });
  const { user } = await ensureUser(v.user);
  await createSession(user.id);
  let next = safeNext(body?.next);
  if (!next) {
    const w = await db.wedding.findFirst({ where: { members: { some: { userId: user.id } } }, orderBy: { createdAt: "desc" }, select: { id: true } });
    next = w ? `/kabinet/${w.id}/taklifnoma` : "/";
  }
  return Response.json({ ok: true, next });
}
