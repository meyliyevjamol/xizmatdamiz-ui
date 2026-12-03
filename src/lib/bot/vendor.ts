import "server-only";
import { db } from "../db";
import { esc, tgDownload } from "../telegram";
import { siteUrl } from "../queries";
import { saveUpload } from "../uploads";
import { moderateVendor } from "../vendor-approve";
import { slugify, formatNumber } from "../utils";
import { REGIONS, VENDOR_CATEGORIES } from "../wedding-data";
import { districtsOf, placeLabel } from "../districts";
import { adminChatIds, contactKeyboard, mainKeyboard, send, type TgCallback, type TgMessage } from "./core";

/** Vendor sign-up conversation: 1 category → 2 name → 3 region → 4 price → 5 photos → 6 link → 7 phone. */
type VData = { category?: string; name?: string; region?: string; district?: string; price?: number; photos?: string[]; link?: string | null };
const FLOW = "vendor";

const catLabel = (id?: string) => VENDOR_CATEGORIES.find((c) => c.id === id)?.single ?? id ?? "";

async function setStep(tgId: string, step: number, data: VData) {
  await db.botSession.upsert({ where: { telegramId: tgId }, create: { telegramId: tgId, flow: FLOW, step, data }, update: { flow: FLOW, step, data } });
}

export async function startVendorFlow(chat: number, tgId: string) {
  await setStep(tgId, 1, {});
  const rows: { text: string; callback_data: string }[][] = [];
  for (let i = 0; i < VENDOR_CATEGORIES.length; i += 2) {
    rows.push(VENDOR_CATEGORIES.slice(i, i + 2).map((c) => ({ text: c.label, callback_data: `vc:${c.id}` })));
  }
  return send(
    chat,
    "🏪 <b>Xizmatingizni bepul qo‘shamiz</b> — 1 daqiqa, 7 ta qisqa savol.\n\nTo‘y qilayotgan oilalar sizni katalogda ko‘radi va “Narxini so‘rash” tugmasi orqali zayavka to‘g‘ridan-to‘g‘ri shu Telegram’ga keladi.\n\n<b>1/7.</b> Qaysi yo‘nalishda xizmat ko‘rsatasiz?\n\n<i>Bekor qilish: /bekor</i>",
    { inline_keyboard: rows },
  );
}

/** Returns true when the message was consumed by an active vendor sign-up. */
export async function vendorOnMessage(m: TgMessage, tgId: string): Promise<boolean> {
  const s = await db.botSession.findUnique({ where: { telegramId: tgId } });
  if (!s || s.flow !== FLOW) return false;
  if (Date.now() - s.updatedAt.getTime() > 86_400_000) {
    await db.botSession.delete({ where: { telegramId: tgId } });
    return false;
  }
  const chat = m.chat.id;
  const d = (s.data ?? {}) as VData;
  const text = (m.text ?? "").trim();

  switch (s.step) {
    case 1:
      await send(chat, "Iltimos, yuqoridagi tugmalardan yo‘nalishni tanlang 👆");
      return true;
    case 2: {
      if (text.length < 2 || text.length > 80) {
        await send(chat, "Biznes nomini yozing (2–80 belgi). Masalan: <i>“Navro‘z” to‘yxonasi</i>");
        return true;
      }
      await setStep(tgId, 3, { ...d, name: text });
      const rows: { text: string; callback_data: string }[][] = [];
      for (let i = 0; i < REGIONS.length; i += 2) rows.push(REGIONS.slice(i, i + 2).map((r) => ({ text: r, callback_data: `vr:${REGIONS.indexOf(r)}` })));
      await send(chat, "<b>3/7.</b> Qaysi hududda ishlaysiz?", { inline_keyboard: rows });
      return true;
    }
    case 3:
      await send(chat, "Hududni tugmalar orqali tanlang 👆");
      return true;
    case 8:
      await send(chat, "Tuman yoki shaharni tugmalar orqali tanlang 👆");
      return true;
    case 4: {
      const n = Number(text.replace(/[^\d]/g, ""));
      const price = /kelish/i.test(text) ? 0 : n;
      if (!Number.isFinite(price) || (price === 0 && !/kelish|0/.test(text))) {
        await send(chat, "Taxminiy narxni raqam bilan yozing (so‘mda). Masalan: <i>5000000</i> yoki <i>kelishiladi</i>");
        return true;
      }
      await setStep(tgId, 5, { ...d, price: Math.min(price, 1e12), photos: [] });
      await send(chat, "<b>5/7.</b> Ishlaringizdan 1–3 ta rasm yuboring 📸 (to‘yxona zali, bezak, portfolio…)", {
        inline_keyboard: [[{ text: "Rasmsiz davom etish →", callback_data: "vp:done" }]],
      });
      return true;
    }
    case 5: {
      if (!m.photo?.length) {
        await send(chat, "Rasm yuboring yoki “Tayyor” tugmasini bosing.", { inline_keyboard: [[{ text: "✅ Tayyor", callback_data: "vp:done" }]] });
        return true;
      }
      const best = m.photo[m.photo.length - 1];
      if (Math.min(best.width, best.height) < 600) {
        await send(chat, `Bu rasm juda kichik (${best.width}×${best.height}) — katalogda xira ko‘rinadi. Iltimos, asl sifatdagi rasm yuboring (skrinshot yoki profil rasmi emas).`, {
          inline_keyboard: [[{ text: "✅ Tayyor", callback_data: "vp:done" }]],
        });
        return true;
      }
      const buf = await tgDownload(best.file_id);
      const photos = [...(d.photos ?? [])];
      if (buf) photos.push(await saveUpload(buf, "jpg"));
      await setStep(tgId, 5, { ...d, photos: photos.slice(0, 3) });
      if (photos.length >= 3) return finishPhotos(chat, tgId, { ...d, photos });
      await send(chat, `📸 ${photos.length} ta rasm qabul qilindi. Yana yuboring yoki “Tayyor”ni bosing.`, {
        inline_keyboard: [[{ text: "✅ Tayyor", callback_data: "vp:done" }]],
      });
      return true;
    }
    case 6: {
      const link = text.match(/(https?:\/\/\S+|@[\w.]{3,})/)?.[0] ?? null;
      if (!link) {
        await send(chat, "Instagram yoki Telegram sahifangiz havolasini yuboring (masalan, <i>@navruz_toyxona</i>) yoki o‘tkazib yuboring.", {
          inline_keyboard: [[{ text: "O‘tkazib yuborish →", callback_data: "vl:skip" }]],
        });
        return true;
      }
      return askPhone(chat, tgId, { ...d, link });
    }
    case 7: {
      const raw = m.contact?.phone_number ?? text;
      const digits = raw.replace(/\D/g, "");
      const phone = digits.length === 9 ? `+998${digits}` : digits.length === 12 ? `+${digits}` : null;
      if (!phone) {
        await send(chat, "Telefon raqamni tugma orqali yuboring yoki <i>90 123 45 67</i> ko‘rinishida yozing.", contactKeyboard);
        return true;
      }
      await finish(chat, tgId, d, phone);
      return true;
    }
  }
  return false;
}

async function finishPhotos(chat: number, tgId: string, d: VData) {
  await setStep(tgId, 6, d);
  await send(chat, "<b>6/7.</b> Instagram yoki Telegram sahifangiz havolasi (ixtiyoriy):", {
    inline_keyboard: [[{ text: "O‘tkazib yuborish →", callback_data: "vl:skip" }]],
  });
  return true;
}

async function askPhone(chat: number, tgId: string, d: VData) {
  await setStep(tgId, 7, d);
  await send(chat, "<b>7/7.</b> Oxirgi qadam: mijozlar bog‘lanadigan <b>telefon raqamingiz</b> 📱", contactKeyboard);
  return true;
}

async function finish(chat: number, tgId: string, d: VData, phone: string) {
  if (!d.category || !d.name || !d.region) {
    await db.botSession.delete({ where: { telegramId: tgId } }).catch(() => {});
    await send(chat, "Nimadir chalkashdi, qaytadan boshlaymiz: /xizmat_qoshish", mainKeyboard);
    return;
  }
  let slug = slugify(d.name) || `xizmat-${Date.now().toString(36)}`;
  if (await db.vendor.findUnique({ where: { slug } })) slug = `${slug}-${Math.random().toString(36).slice(2, 6)}`;
  const link = d.link ?? null;
  const v = await db.vendor.create({
    data: {
      slug,
      name: d.name,
      category: d.category,
      region: d.region,
      district: d.district ?? null,
      phone,
      priceFrom: BigInt(Math.round(d.price ?? 0)),
      instagram: handles(link).instagram,
      telegram: handles(link).telegram,
      coverImage: d.photos?.[0] ?? null,
      images: d.photos ?? [],
      status: "PENDING",
      ownerTelegramId: tgId,
    },
  });
  await db.botSession.delete({ where: { telegramId: tgId } }).catch(() => {});
  await send(chat, `🎉 Rahmat! <b>${esc(d.name)}</b> moderatsiyaga yuborildi. Tasdiqlangach katalogda chiqadi va sizga xabar beramiz.\n\nMijozlardan zayavkalar shu chatga keladi.`, mainKeyboard);

  const admins = await adminChatIds();
  const card =
    `🆕 <b>Yangi xizmat (tasdiq kutmoqda)</b>\n\n` +
    `🏷 ${esc(catLabel(d.category))}\n<b>${esc(d.name)}</b>\n📍 ${esc(d.region)}\n💰 ${d.price ? `${formatNumber(d.price)} so‘mdan` : "kelishiladi"}\n📞 ${esc(phone)}` +
    (link ? `\n🔗 ${esc(link)}` : "") +
    `\n🖼 Rasmlar: ${d.photos?.length ?? 0}`;
  for (const a of admins) {
    await send(a, card, {
      inline_keyboard: [
        [
          { text: "✅ Tasdiqlash", callback_data: `va:${v.id}` },
          { text: "❌ Rad etish", callback_data: `vx:${v.id}` },
        ],
        [{ text: "✏️ Admin panelda ochish", url: `${siteUrl()}/admin/xizmatlar/${v.id}` }],
      ],
    });
  }
}

/** Inline buttons of the vendor flow + admin moderation. Returns true when handled. */
export async function vendorOnCallback(q: TgCallback, tgId: string): Promise<boolean> {
  const chat = q.message?.chat.id;
  const [k, arg] = (q.data ?? "").split(":", 2);
  if (!chat || !["vc", "vr", "vd", "vp", "vl", "va", "vx"].includes(k)) return false;

  if (k === "va" || k === "vx") {
    const admins = await adminChatIds();
    if (!admins.includes(tgId)) return true;
    const v = await db.vendor.findUnique({ where: { id: arg } });
    if (!v) return true;
    const ok = k === "va";
    await moderateVendor(v.id, ok ? "APPROVED" : "REJECTED");
    await send(chat, ok ? `✅ <b>${esc(v.name)}</b> tasdiqlandi va katalogga qo‘shildi.` : `❌ <b>${esc(v.name)}</b> rad etildi.`);
    return true;
  }

  const s = await db.botSession.findUnique({ where: { telegramId: tgId } });
  if (!s || s.flow !== FLOW) {
    await send(chat, "Bu so‘rovnoma tugagan. Qaytadan boshlash: /xizmat_qoshish");
    return true;
  }
  const d = (s.data ?? {}) as VData;
  if (k === "vc" && s.step === 1 && VENDOR_CATEGORIES.some((c) => c.id === arg)) {
    await setStep(tgId, 2, { ...d, category: arg });
    await send(chat, `✔️ ${esc(catLabel(arg))}\n\n<b>2/7.</b> Biznesingiz nomi? Masalan: <i>“Navro‘z” to‘yxonasi</i>`);
  } else if (k === "vr" && s.step === 3 && REGIONS[Number(arg)]) {
    const region = REGIONS[Number(arg)];
    const list = districtsOf(region);
    await setStep(tgId, 8, { ...d, region });
    const rows: { text: string; callback_data: string }[][] = [];
    for (let i = 0; i < list.length; i += 3) rows.push(list.slice(i, i + 3).map((x) => ({ text: x, callback_data: `vd:${list.indexOf(x)}` })));
    rows.push([{ text: "Butun viloyat bo‘yicha →", callback_data: "vd:skip" }]);
    await send(chat, `✔️ ${esc(region)}

Qaysi tuman yoki shaharda?`, { inline_keyboard: rows });
  } else if (k === "vd" && s.step === 8) {
    const district = arg === "skip" ? undefined : districtsOf(d.region)[Number(arg)];
    await setStep(tgId, 4, { ...d, district });
    await send(chat, `✔️ ${esc(placeLabel(d.region, district))}

<b>4/7.</b> Taxminiy narxingiz qancha? (so‘mda, “...dan boshlab”)
Masalan: <i>5000000</i> yoki <i>kelishiladi</i>`);
  } else if (k === "vp" && s.step === 5) {
    await finishPhotos(chat, tgId, d);
  } else if (k === "vl" && s.step === 6) {
    await askPhone(chat, tgId, { ...d, link: null });
  }
  return true;
}

export async function cancelFlow(chat: number, tgId: string) {
  await db.botSession.delete({ where: { telegramId: tgId } }).catch(() => {});
  return send(chat, "Bekor qilindi.", mainKeyboard);
}

/** "@name", instagram.com/name or t.me/name → plain handle in the right field. */
function handles(link: string | null) {
  if (!link) return { instagram: null, telegram: null };
  const tgm = link.match(/t\.me\/([\w]+)/i);
  if (tgm) return { instagram: null, telegram: tgm[1] };
  const ig = link.match(/instagram\.com\/([\w.]+)/i) ?? link.match(/^@([\w.]+)/);
  return { instagram: ig ? ig[1] : null, telegram: null };
}
