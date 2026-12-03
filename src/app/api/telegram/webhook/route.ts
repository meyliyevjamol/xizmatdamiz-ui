import QRCode from "qrcode";
import { db } from "@/lib/db";
import { siteUrl } from "@/lib/queries";
import { esc, tg, tgDocument, tgPhoto, webhookSecret } from "@/lib/telegram";
import { RenderError, renderExport } from "@/lib/render";
import { magicUrl } from "@/lib/magic";
import { formatDate } from "@/lib/utils";
import { appButton, contactKeyboard, ensureUser, mainKeyboard, send, type TgCallback, type TgMessage, type Update } from "@/lib/bot/core";
import { claimDraft } from "@/lib/bot/draft";
import { cancelFlow, startVendorFlow, vendorOnCallback, vendorOnMessage } from "@/lib/bot/vendor";

export async function POST(req: Request) {
  if (req.headers.get("x-telegram-bot-api-secret-token") !== webhookSecret()) {
    return new Response("forbidden", { status: 403 });
  }
  const update = (await req.json()) as Update;
  try {
    if (update.message) await onMessage(update.message);
    else if (update.callback_query) await onCallback(update.callback_query);
  } catch (e) {
    console.error("webhook", e);
  }
  return Response.json({ ok: true });
}

const HELP =
  "💌 /taklifnoma — taklifnomalaringiz\n📄 /pdf — chop etish uchun PDF\n📱 /story — story rasmi\n🧮 /xarajatlar — to‘y xarajatlari\n🏪 /xizmat_qoshish — xizmatingizni katalogga qo‘shish\n🌐 /kirish — saytga kirish";

async function onMessage(m: TgMessage) {
  if (m.chat.type !== "private" || !m.from) return;
  const chat = m.chat.id;
  const tgId = String(m.from.id);
  const text = (m.text ?? "").trim();
  const [cmd, arg] = text.split(/\s+/, 2);

  if (cmd === "/bekor") return cancelFlow(chat, tgId);
  // an active vendor sign-up consumes text/photos/contact first (commands still work)
  if (!cmd.startsWith("/") && (await vendorOnMessage(m, tgId))) return;
  if (m.contact) return onContact(m, tgId);

  if (cmd === "/start" && arg?.startsWith("draft_")) return claimDraft(chat, m.from, arg.slice(6));
  if (cmd === "/start" && arg?.startsWith("login_")) return confirmLogin(chat, m, arg.slice(6));
  if (cmd === "/start" && arg?.startsWith("admin_")) return linkAdmin(chat, tgId, arg.slice(6));
  if (cmd === "/xizmat_qoshish" || text === "🏪 Xizmat qo‘shish" || (cmd === "/start" && arg === "vendor")) return startVendorFlow(chat, tgId);
  if ((cmd === "/start" && arg === "taklifnoma") || cmd === "/taklifnoma" || cmd === "/toylarim" || text === "💌 Taklifnomalarim") {
    await ensureUser(m.from);
    return listWeddings(chat, tgId);
  }
  if (cmd === "/xarajatlar" || text === "🧮 Xarajatlar") return budgetLink(chat, m);
  if (cmd === "/pdf" || cmd === "/story" || (cmd === "/start" && (arg === "pdf" || arg === "story"))) {
    const what = cmd === "/story" || arg === "story" ? "story" : "pdf";
    const { user } = await ensureUser(m.from);
    const ws = await db.wedding.findMany({ where: { members: { some: { userId: user.id } }, invitation: { isNot: null } }, orderBy: { createdAt: "desc" }, take: 10 });
    if (!ws.length) return listWeddings(chat, tgId);
    if (ws.length === 1) return sendExport(chat, user.id, ws[0].id, what);
    return send(chat, "Qaysi to‘y uchun?", { inline_keyboard: ws.map((w) => [{ text: `💍 ${w.groomName} & ${w.brideName}`, callback_data: `${what}:${w.id}` }]) });
  }
  if (cmd === "/kirish") {
    const { user } = await ensureUser(m.from);
    return send(chat, "Kabinetni Telegram ichida yoki brauzerda oching 👇", {
      inline_keyboard: [[appButton("📱 Telegram ichida ochish", "/kabinet")], [{ text: "🌐 Brauzerda ochish", url: await magicUrl(user.id, "/kabinet") }]],

    });
  }

  // default / plain /start
  const { user, created } = await ensureUser(m.from);
  return send(
    chat,
    (created
      ? `Assalomu alaykum, <b>${esc(user.fullName)}</b>! <b>Xizmatdamiz24</b> botiga xush kelibsiz 💍\n\nBu yerda bepul to‘y taklifnomasi (Story rasmi, PDF, onlayn havola) olasiz, xarajatlarni hisoblaysiz.\n\n`
      : `Assalomu alaykum, <b>${esc(user.fullName)}</b>!\n\n`) +
      HELP +
      (user.phone ? "" : "\n\n<i>Saytda telefon raqam bilan ochilgan hisobingiz bo‘lsa, bog‘lash uchun raqamingizni yuboring (ixtiyoriy).</i>"),
    created
      ? { inline_keyboard: [[appButton("✨ Taklifnoma yaratish", "/")], [appButton("🧮 Xarajatlarni hisoblash", "/kalkulyator")]] }
      : mainKeyboard,
  ).then(() => (created ? send(chat, "Menyu pastda 👇", mainKeyboard) : null));
}

/** Site "Telegram orqali kirish": no phone needed any more — the Telegram account is enough. */
async function confirmLogin(chat: number, m: TgMessage, token: string) {
  const lt = await db.loginToken.findUnique({ where: { id: token } });
  if (!lt || lt.status !== "PENDING" || lt.expiresAt < new Date()) {
    return send(chat, "⏳ Kirish havolasining muddati tugagan. Saytda “Telegram orqali kirish” tugmasini qaytadan bosing.");
  }
  const { user } = await ensureUser(m.from!);
  await db.loginToken.update({ where: { id: token }, data: { status: "CONFIRMED", telegramId: String(m.from!.id), userId: user.id } });
  return send(chat, `✅ <b>Kirish tasdiqlandi!</b>\n\nSaytga qayting — kabinetingiz ochiladi.`, mainKeyboard);
}

async function budgetLink(chat: number, m: TgMessage) {
  const { user } = await ensureUser(m.from!);
  const w = await db.wedding.findFirst({ where: { members: { some: { userId: user.id } } }, orderBy: { createdAt: "desc" } });
  if (!w) {
    return send(chat, "🧮 To‘y xarajatlarini 1 daqiqada hisoblang — hudud, mehmonlar soni va darajani tanlang:", {
      inline_keyboard: [[appButton("🧮 Kalkulyatorni ochish", "/kalkulyator")]],
    });
  }
  return send(chat, `🧮 <b>${esc(w.groomName)} & ${esc(w.brideName)}</b> — xarajatlar ro‘yxati va byudjet:`, {
    inline_keyboard: [[appButton("📋 Xarajatlarni ochish", `/kabinet/${w.id}/xarajatlar`)]],
  });
}

function normalize(raw: string) {
  const d = raw.replace(/\D/g, "");
  if (d.length === 9) return `+998${d}`;
  return `+${d}`;
}

/** Optional phone sharing: links (merges) the Telegram account with a phone-registered site account. */
async function onContact(m: TgMessage, tgId: string) {
  const chat = m.chat.id;
  const c = m.contact!;
  if (c.user_id && String(c.user_id) !== tgId) {
    return send(chat, "Iltimos, o‘zingizning raqamingizni tugma orqali yuboring.", contactKeyboard);
  }
  const phone = normalize(c.phone_number);
  const byPhone = await db.user.findUnique({ where: { phone } });
  const byTg = await db.user.findUnique({ where: { telegramId: tgId } });
  let user;
  if (byPhone && byTg && byPhone.id !== byTg.id) {
    // merge the bot-created account into the phone account
    const memberships = await db.weddingMember.findMany({ where: { userId: byTg.id } });
    for (const mm of memberships) {
      const dup = await db.weddingMember.findUnique({ where: { weddingId_userId: { weddingId: mm.weddingId, userId: byPhone.id } } });
      if (dup) await db.weddingMember.delete({ where: { id: mm.id } });
      else await db.weddingMember.update({ where: { id: mm.id }, data: { userId: byPhone.id } });
    }
    await db.wedding.updateMany({ where: { ownerId: byTg.id }, data: { ownerId: byPhone.id } });
    await db.task.updateMany({ where: { assigneeId: byTg.id }, data: { assigneeId: byPhone.id } });
    await db.guestDraft.updateMany({ where: { claimedById: byTg.id }, data: { claimedById: byPhone.id } });
    await db.user.delete({ where: { id: byTg.id } });
    user = await db.user.update({ where: { id: byPhone.id }, data: { telegramId: tgId } });
  } else if (byPhone) {
    user = byPhone.telegramId === tgId ? byPhone : await db.user.update({ where: { id: byPhone.id }, data: { telegramId: tgId } });
  } else if (byTg) {
    user = await db.user.update({ where: { id: byTg.id }, data: { phone } });
  } else {
    const name = [m.from?.first_name, m.from?.last_name].filter(Boolean).join(" ") || c.first_name || "Foydalanuvchi";
    user = await db.user.create({ data: { phone, fullName: name, telegramId: tgId } });
  }

  const pending = await db.loginToken.findFirst({
    where: { telegramId: tgId, status: "PENDING", expiresAt: { gt: new Date() } },
    orderBy: { createdAt: "desc" },
  });
  if (pending) {
    await db.loginToken.update({ where: { id: pending.id }, data: { status: "CONFIRMED", userId: user.id } });
    return send(chat, `✅ <b>Rahmat, ${esc(user.fullName)}!</b>\n\nKirish tasdiqlandi — saytga qayting.`, mainKeyboard);
  }
  await send(chat, `✅ Raqamingiz saqlandi, <b>${esc(user.fullName)}</b>!`, mainKeyboard);
  return listWeddings(chat, tgId);
}

async function listWeddings(chat: number, tgId: string) {
  const user = await db.user.findUnique({ where: { telegramId: tgId } });
  if (!user) return send(chat, "Avval telefon raqamingizni yuboring.", contactKeyboard);
  const weddings = await db.wedding.findMany({ where: { members: { some: { userId: user.id } } }, orderBy: { createdAt: "desc" }, take: 10 });
  if (!weddings.length) {
    return send(chat, "Sizda hali taklifnoma yo‘q. Saytda 2 daqiqada yarating — ro‘yxatdan o‘tish shart emas 👇", {
      inline_keyboard: [[appButton("✨ Bepul taklifnoma yaratish", "/")]],
    });
  }
  if (weddings.length === 1) return sendInvitation(chat, user.id, weddings[0].id);
  return send(chat, "Qaysi to‘yning taklifnomasi kerak?", {
    inline_keyboard: weddings.map((w) => [{ text: `💍 ${w.groomName} & ${w.brideName}`, callback_data: `inv:${w.id}` }]),
  });
}

async function sendInvitation(chat: number, userId: string, weddingId: string) {
  const w = await db.wedding.findFirst({
    where: { id: weddingId, members: { some: { userId } } },
    include: { invitation: true, events: { orderBy: [{ order: "asc" }, { id: "asc" }] }, _count: { select: { rsvps: true, gifts: true } } },
  });
  if (!w) return send(chat, "To‘y topilmadi.");
  const url = `${siteUrl()}/t/${w.slug}`;

  if (!w.invitation?.isPublished) {
    return send(chat, `💌 <b>${esc(w.groomName)} & ${esc(w.brideName)}</b>\n\nTaklifnoma hali <b>e’lon qilinmagan</b>. Saytda shablonni tanlab, “E’lon qilish” tugmasini bosing.`, {
      inline_keyboard: [[appButton("✏️ Taklifnomani tayyorlash", `/kabinet/${w.id}/taklifnoma`)]],
    });
  }

  const events = w.events
    .map((e) => `🕰 <b>${esc(e.time ?? "")}</b> — ${esc(e.title)}${e.placeName ? `\n      📍 ${esc(e.placeName)}` : ""}`)
    .join("\n");
  const attending = await db.rsvp.aggregate({ where: { weddingId: w.id, attending: true }, _sum: { people: true } });

  const caption =
    `💌 <b>${esc(w.groomName)} & ${esc(w.brideName)}</b>\n` +
    (w.weddingDate ? `📅 ${formatDate(w.weddingDate, true)}\n` : "") +
    (events ? `\n${events}\n` : "") +
    `\n🔗 ${url}\n\n` +
    `👥 Javoblar: ${w._count.rsvps} (keladi: ${attending._sum.people ?? 0} kishi) · 🎁 tilaklar: ${w._count.gifts}\n\n` +
    `<i>QR kodni chop etilgan taklifnomaga qo‘yishingiz mumkin. Havolani mehmonlarga yuborish uchun “Ulashish” tugmasini bosing.</i>`;

  const png = await QRCode.toBuffer(url, { width: 720, margin: 2, color: { dark: "#17463e", light: "#ffffff" } });
  const shareText = `${w.groomName} va ${w.brideName}ning to‘yiga taklif etamiz! 💍`;
  await tgPhoto(chat, png, caption, {
    inline_keyboard: [
      [{ text: "💌 Taklifnomani ochish", url }],
      [{ text: "📤 Mehmonlarga ulashish", url: `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(shareText)}` }],
      [
        { text: "📄 PDF (chop etish)", callback_data: `pdf:${w.id}` },
        { text: "📱 Story rasmi", callback_data: `story:${w.id}` },
      ],
      [
        appButton("🖨 Boshqa formatlar", `/kabinet/${w.id}/chop-etish`),
        appButton("👥 Mehmonlar", `/kabinet/${w.id}/mehmonlar`),
      ],
    ],
  });
}

/** Renders and sends the print PDF (A5, bleed + crop marks) or the Instagram story PNG as a file. */
async function sendExport(chat: number, userId: string, weddingId: string, what: "pdf" | "story") {
  const member = await db.weddingMember.findUnique({ where: { weddingId_userId: { weddingId, userId } } });
  if (!member) return send(chat, "To‘y topilmadi.");
  await tg("sendChatAction", { chat_id: chat, action: what === "pdf" ? "upload_document" : "upload_photo" });
  try {
    const { buf, filename, mime, wedding: w } = await renderExport(
      weddingId,
      what === "pdf"
        ? { kind: "pdf", fmt: "a5", template: "", side: "front", bleed: true, marks: true, nup: false }
        : { kind: "png", fmt: "story", template: "", side: "front", bleed: false, marks: false, nup: false },
    );
    const names = `<b>${esc(w.groomName)} & ${esc(w.brideName)}</b>`;
    const caption =
      what === "pdf"
        ? `🖨 ${names}\nA5 taklifnoma: 1-sahifa old tomoni, 2-sahifa orqa tomoni. 300 DPI, 3 mm bleed va kesish belgilari bilan, bosmaxonaga shu faylni bering.`
        : `📱 ${names}\nInstagram / Telegram story uchun rasm (1080×1920).`;
    const ok = await tgDocument(chat, buf, filename, mime, caption, {
      inline_keyboard: [[appButton("🖨 Boshqa format (A6, Euro, A4 varaq…)", `/kabinet/${weddingId}/chop-etish`)], [{ text: "🖨 Qog‘ozga chiqartirish (bosmaxonalar)", url: `${siteUrl()}/xizmatlar?tur=matbaa` }]],
    });
    if (!ok) await send(chat, "Faylni yuborib bo‘lmadi, qayta urinib ko‘ring.");
  } catch (e) {
    console.error("bot export", e);
    await send(chat, e instanceof RenderError ? `⚠️ ${esc(e.message)}` : "⚠️ Faylni tayyorlashda xatolik. Birozdan so‘ng qayta urinib ko‘ring.");
  }
}


async function onCallback(q: TgCallback) {
  const chat = q.message?.chat.id;
  const tgId = String(q.from.id);
  const [kind, weddingId] = (q.data ?? "").split(":", 2);
  const exporting = kind === "pdf" || kind === "story";
  await tg("answerCallbackQuery", { callback_query_id: q.id, text: exporting ? "Tayyorlanmoqda… bir necha soniya" : undefined });
  if (await vendorOnCallback(q, tgId)) return;
  if (!chat || !weddingId) return;
  const user = await db.user.findUnique({ where: { telegramId: tgId } });
  if (!user) return;
  if (kind === "inv") return sendInvitation(chat, user.id, weddingId);
  if (exporting) return sendExport(chat, user.id, weddingId, kind);
}

/** Admin panel → “Telegram’ni ulash”: this chat starts receiving new-vendor cards with approve buttons. */
async function linkAdmin(chat: number, tgId: string, token: string) {
  const a = token.length >= 16 ? await db.adminAccount.findUnique({ where: { linkToken: token } }) : null;
  if (!a) return send(chat, "⏳ Havola eskirgan. Admin paneldagi “Telegram’ni ulash” tugmasini qaytadan bosing.");
  await db.adminAccount.updateMany({ where: { telegramId: tgId, NOT: { id: a.id } }, data: { telegramId: null } });
  await db.adminAccount.update({ where: { id: a.id }, data: { telegramId: tgId, linkToken: null } });
  return send(chat, `✅ Admin bildirishnomalari ulandi (<b>${esc(a.login)}</b>).\n\nYangi xizmatlar shu yerga “Tasdiqlash / Rad etish” tugmalari bilan keladi.`);
}
