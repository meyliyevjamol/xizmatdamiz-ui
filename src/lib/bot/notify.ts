import "server-only";
import { db } from "../db";
import { esc } from "../telegram";
import { siteUrl } from "../queries";
import { formatDate, formatNumber } from "../utils";
import { VENDOR_CATEGORIES } from "../wedding-data";
import { adminChatIds, send } from "./core";

/** Telegram ids of the people running a wedding (owner, side heads, the couple). */
async function weddingChats(weddingId: string) {
  const rows = await db.weddingMember.findMany({
    where: { weddingId, OR: [{ role: { in: ["OWNER", "ADMIN"] } }, { isCouple: true }], user: { telegramId: { not: null } } },
    select: { user: { select: { telegramId: true } } },
  });
  return [...new Set(rows.map((r) => r.user.telegramId!))];
}

export async function notifyRsvp(weddingId: string, r: { guestName: string; attending: boolean; people: number; message: string | null }) {
  const chats = await weddingChats(weddingId);
  if (!chats.length) return;
  const total = await db.rsvp.aggregate({ where: { weddingId, attending: true }, _sum: { people: true } });
  const text = r.attending
    ? `🎉 <b>Yangi javob!</b> ${esc(r.guestName)} ${r.people > 1 ? `${r.people} kishi bilan ` : ""}kelishini bildirdi.`
    : `💬 <b>${esc(r.guestName)}</b> afsuski, kela olmasligini bildirdi.`;
  const msg = r.message ? `\n\n“${esc(r.message.slice(0, 300))}”` : "";
  for (const c of chats) {
    await send(c, `${text}${msg}\n\n👥 Jami keladi: <b>${total._sum.people ?? 0}</b> kishi`, {
      inline_keyboard: [[{ text: "👥 Mehmonlar ro‘yxati", url: `${siteUrl()}/kabinet/${weddingId}/mehmonlar` }]],
    });
  }
}

export async function deliverLead(leadId: string) {
  const l = await db.vendorLead.findUnique({ where: { id: leadId }, include: { vendor: true } });
  if (!l) return false;
  const cat = VENDOR_CATEGORIES.find((c) => c.id === l.vendor.category)?.single ?? "";
  const text =
    `🔥 <b>Yangi zayavka</b> — ${esc(l.vendor.name)}${cat ? ` (${esc(cat)})` : ""}\n\n` +
    `👤 ${esc(l.name)}${l.phone ? `\n📞 ${esc(l.phone)}` : ""}` +
    (l.date ? `\n📅 To‘y sanasi: <b>${formatDate(l.date, true)}</b>` : "") +
    (l.region ? `\n📍 ${esc(l.region)}` : "") +
    (l.guestCount ? `\n👥 ${formatNumber(l.guestCount)} mehmon` : "") +
    (l.note ? `\n\n“${esc(l.note.slice(0, 400))}”` : "") +
    `\n\n<i>Xizmatdamiz24.uz orqali</i>`;
  const targets = l.vendor.ownerTelegramId ? [l.vendor.ownerTelegramId] : await adminChatIds();
  let ok = false;
  for (const t of targets) ok = !!(await send(t, l.vendor.ownerTelegramId ? text : `${text}\n\n⚠️ Bu xizmat botga ulanmagan — mijozga o‘zingiz bog‘laning.`)) || ok;
  await db.vendorLead.update({ where: { id: l.id }, data: { delivered: ok } });
  return ok;
}
