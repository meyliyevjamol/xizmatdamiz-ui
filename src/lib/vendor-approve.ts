import "server-only";
import { readFile } from "fs/promises";
import path from "path";
import { db } from "./db";
import { esc, tg, tgPhoto } from "./telegram";
import { siteUrl } from "./queries";
import { getSetting } from "./settings";
import { placeLabel } from "./districts";
import { formatNumber } from "./utils";
import { UPLOAD_DIR } from "./uploads";
import { VENDOR_CATEGORIES } from "./wedding-data";

/**
 * Approve / reject a vendor. On approval the vendor goes into its category (“guruh”) in the catalog,
 * the owner is told in Telegram, and — if a channel is set in the admin settings — it’s announced there.
 */
export async function moderateVendor(id: string, status: "APPROVED" | "REJECTED", category?: string) {
  const cat = category && VENDOR_CATEGORIES.some((c) => c.id === category) ? category : undefined;
  const v = await db.vendor.update({ where: { id }, data: { status, isActive: status === "APPROVED" ? true : undefined, category: cat } });
  const url = `${siteUrl()}/xizmatlar/${v.slug}`;
  if (v.ownerTelegramId) {
    await tg("sendMessage", {
      chat_id: v.ownerTelegramId,
      parse_mode: "HTML",
      text:
        status === "APPROVED"
          ? `🎉 <b>${esc(v.name)}</b> tasdiqlandi va katalogga qo‘shildi!\n${url}\n\nMijozlar “Narxini so‘rash”ni bosganda zayavka shu yerga keladi.`
          : `Afsuski, <b>${esc(v.name)}</b> hozircha tasdiqlanmadi. Ma’lumotlarni aniqlashtirib, qaytadan yuborishingiz mumkin: /xizmat_qoshish`,
    });
  }
  if (status === "APPROVED") {
    const channel = await getSetting("vendor_channel");
    if (channel) {
      const label = VENDOR_CATEGORIES.find((c) => c.id === v.category)?.label ?? "";
      const caption =
        `🆕 <b>${esc(v.name)}</b>\n🏷 ${esc(label)}\n📍 ${esc(placeLabel(v.region, v.district))}` +
        (Number(v.priceFrom) ? `\n💰 ${formatNumber(Number(v.priceFrom))} so‘mdan` : "") +
        `\n\n👉 ${url}`;
      const cover = v.coverImage?.match(/^\/api\/files\/([\w.-]+)$/)?.[1];
      const buf = cover ? await readFile(path.join(UPLOAD_DIR, cover)).catch(() => null) : null;
      if (buf) await tgPhoto(channel, buf, caption);
      else await tg("sendMessage", { chat_id: channel, text: caption, parse_mode: "HTML" });
    }
  }
  return v;
}
