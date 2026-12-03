import { createHash, timingSafeEqual } from "crypto";
import { db } from "@/lib/db";
import { appButton, ensureMenuButton, send } from "@/lib/bot/core";
import { esc } from "@/lib/telegram";

const KEY = createHash("sha256").update(`cron:${process.env.AUTH_SECRET ?? ""}`).digest("hex");
const H = 3_600_000;

/** Bot follow-ups, called every ~10 min by the cron container. Each user gets each nudge at most once. */
export async function POST(req: Request) {
  const got = req.headers.get("x-cron-key") ?? "";
  if (!process.env.AUTH_SECRET || got.length !== KEY.length || !timingSafeEqual(Buffer.from(got), Buffer.from(KEY))) {
    return new Response("forbidden", { status: 403 });
  }
  await ensureMenuButton();
  const now = Date.now();
  let sent1 = 0;
  let sent2 = 0;

  // 1) 24h later: invitation made, budget never opened → offer the calculator
  const n1 = await db.user.findMany({
    where: { telegramId: { not: null }, nudge1At: null, createdAt: { lt: new Date(now - 24 * H), gt: new Date(now - 7 * 24 * H) }, memberships: { some: { role: "OWNER" } } },
    take: 40,
    select: { id: true, telegramId: true, memberships: { where: { role: "OWNER" }, select: { weddingId: true }, take: 1 } },
  });
  for (const u of n1) {
    await db.user.update({ where: { id: u.id }, data: { nudge1At: new Date() } });
    const opened = await db.analyticsEvent.count({ where: { name: "budget_opened", userId: u.id } });
    const wid = u.memberships[0]?.weddingId;
    if (opened || !wid) continue;
    const ok = await send(u.telegramId!, "💌 Taklifnomangiz yoqdimi?\n\nEndi to‘y xarajatlarini ham <b>1 daqiqada</b> hisoblab qo‘yamizmi? To‘yxona, osh, artistlar, libos — 40 ta tayyor band, narxlarni o‘zingiz o‘zgartirasiz.", {
      inline_keyboard: [[appButton("🧮 Xarajatlarni hisoblash", `/kabinet/${wid}/xarajatlar`)]],
    });
    if (ok) sent1++;
  }

  // 2) 4 days later: guest list still empty → suggest personal invitations
  const n2 = await db.user.findMany({
    where: { telegramId: { not: null }, nudge2At: null, createdAt: { lt: new Date(now - 4 * 24 * H), gt: new Date(now - 14 * 24 * H) }, memberships: { some: { role: "OWNER" } } },
    take: 40,
    select: { id: true, telegramId: true, memberships: { where: { role: "OWNER" }, select: { weddingId: true, wedding: { select: { groomName: true, brideName: true } } }, take: 1 } },
  });
  for (const u of n2) {
    await db.user.update({ where: { id: u.id }, data: { nudge2At: new Date() } });
    const m = u.memberships[0];
    if (!m || (await db.guest.count({ where: { weddingId: m.weddingId } }))) continue;
    const ok = await send(
      u.telegramId!,
      `✍️ Har bir mehmonga <b>o‘z ismi bilan</b> (“Hurmatli Alisher aka va oilasi!”) taklifnoma yuborishni sinab ko‘ring.\n\nRo‘yxatni nusxalab qo‘yasiz — ${esc(m.wedding.groomName)} va ${esc(m.wedding.brideName)} taklifnomasi har biriga alohida havola bilan ketadi, kim ochgani va kim kelishi ko‘rinib turadi.`,
      { inline_keyboard: [[appButton("👥 Mehmonlar ro‘yxatini tuzish", `/kabinet/${m.weddingId}/mehmonlar`)]] },
    );
    if (ok) sent2++;
  }

  // housekeeping
  await db.magicLink.deleteMany({ where: { expiresAt: { lt: new Date(now - 7 * 24 * H) } } });
  await db.botSession.deleteMany({ where: { updatedAt: { lt: new Date(now - 3 * 24 * H) } } });
  return Response.json({ ok: true, sent1, sent2 });
}
