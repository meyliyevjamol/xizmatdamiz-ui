import { createSession } from "@/lib/auth";
import { ensureUser } from "@/lib/bot/core";
import { claimDraft } from "@/lib/bot/draft";
import { verifyInitData } from "@/lib/telegram-webapp";

/** Inside the Mini App: claim the landing/calculator draft right away — files go to the user's bot chat. */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { initData?: string; code?: string } | null;
  const v = verifyInitData(body?.initData);
  if (!v) return Response.json({ error: "Telegram ma’lumotlari tasdiqlanmadi" }, { status: 401 });
  if (!body?.code || !/^[a-z0-9]{8}$/.test(body.code)) return Response.json({ error: "Qoralama topilmadi" }, { status: 400 });
  const { user } = await ensureUser(v.user);
  await createSession(user.id);
  const weddingId = await claimDraft(v.user.id, v.user, body.code);
  return Response.json({ ok: true, next: weddingId ? `/kabinet/${weddingId}/taklifnoma` : "/kabinet" });
}
