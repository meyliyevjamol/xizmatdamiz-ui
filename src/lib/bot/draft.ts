import "server-only";
import { db } from "../db";
import { tg, tgDocument, esc } from "../telegram";
import { siteUrl } from "../queries";
import { track } from "../analytics";
import { renderExport } from "../render";
import { createWeddingRecord } from "../wedding-create";
import { estimate, LEVELS, scaleFor } from "../calc";
import { STAGES } from "../wedding-data";
import { formatNumber } from "../utils";
import { appButton, send, ensureUser, mainKeyboard, type TgUser } from "./core";

/** /start draft_<code> — turns the landing-page draft into a wedding and sends the files right away. */
export async function claimDraft(chat: number, from: TgUser, code: string): Promise<string | null> {
  const { user } = await ensureUser(from);
  const draft = await db.guestDraft.findUnique({ where: { code } });
  if (!draft) {
    await send(chat, "⏳ Bu havola eskirgan. Saytda taklifnomani qaytadan tayyorlab, “Telegram’ga bepul olish” tugmasini bosing.", {
      inline_keyboard: [[{ text: "✨ Taklifnoma yaratish", url: siteUrl() }]],
    });
    return null;
  }
  if (draft.kind === "calc") return claimCalc(chat, user.id, draft);

  await tg("sendChatAction", { chat_id: chat, action: "upload_photo" });
  await send(chat, `💌 <b>${esc(draft.groomName)} & ${esc(draft.brideName)}</b>\n\nTaklifnomangiz tayyorlanmoqda… bir necha soniya ⏳`, mainKeyboard);

  // Re-use the wedding made from this draft earlier (same user), otherwise create a new one.
  let weddingId: string | null = null;
  if (draft.weddingId && draft.claimedById === user.id) {
    const existing = await db.wedding.findFirst({ where: { id: draft.weddingId, members: { some: { userId: user.id } } } });
    if (existing) weddingId = existing.id;
  }
  // one wedding per user: a new invitation from the landing updates the wedding they already own
  if (!weddingId) {
    const own = await db.weddingMember.findFirst({ where: { userId: user.id, role: "OWNER" }, orderBy: { createdAt: "desc" }, select: { weddingId: true } });
    if (own) weddingId = own.weddingId;
  }
  const inv = {
    templateId: draft.templateId,
    fontId: draft.fontId,
    headline: draft.headline,
    message: draft.message,
    hosts: draft.hosts,
    photoUrl: draft.photoUrl,
    musicTrack: draft.musicTrack,
    isPublished: true,
  };
  if (weddingId) {
    await db.wedding.update({
      where: { id: weddingId },
      data: { groomName: draft.groomName, brideName: draft.brideName, weddingDate: draft.weddingDate, region: draft.region ?? undefined, district: draft.district ?? undefined },
    });
    await db.invitation.update({
      where: { weddingId },
      data: { ...inv, headline: inv.headline ?? undefined, message: inv.message ?? undefined, hosts: inv.hosts ?? undefined },
    });
    const bazm = await db.weddingEvent.findFirst({ where: { weddingId, kind: "bazm" } });
    if (bazm) {
      await db.weddingEvent.update({
        where: { id: bazm.id },
        data: { date: draft.weddingDate, time: draft.eventTime ?? bazm.time, placeName: draft.venueName ?? bazm.placeName, address: draft.venueAddress ?? bazm.address },
      });
    }
    await db.weddingEvent.updateMany({ where: { weddingId, kind: "nahorgi_osh" }, data: { date: draft.weddingDate } });
  } else {
    const w = await createWeddingRecord({
      userId: user.id,
      groomName: draft.groomName || "Kuyov",
      brideName: draft.brideName || "Kelin",
      who: "kuyov",
      region: draft.region,
      district: draft.district,
      weddingDate: draft.weddingDate,
      bazm: { time: draft.eventTime, placeName: draft.venueName, address: draft.venueAddress },
      invitation: inv,
    });
    weddingId = w.id;
  }
  await db.guestDraft.update({ where: { id: draft.id }, data: { claimedById: user.id, weddingId } });
  await deliverFiles(chat, user.id, weddingId, draft.id);
  return weddingId;
}

/** Story PNG + print PDF + online link with the follow-up buttons. */
export async function deliverFiles(chat: number, userId: string, weddingId: string, draftId?: string) {
  const w = await db.wedding.findUnique({ where: { id: weddingId } });
  if (!w) return;
  const names = `<b>${esc(w.groomName)} & ${esc(w.brideName)}</b>`;
  const url = `${siteUrl()}/t/${w.slug}`;
  let delivered = 0;
  try {
    const story = await renderExport(weddingId, { kind: "png", fmt: "story", template: "", side: "front", bleed: false, marks: false, nup: false });
    if (await tgDocument(chat, story.buf, story.filename, story.mime, `🖼 ${names}\nPNG rasm (1080×1920, asl sifatda) — saqlab oling va Instagram/Telegram story’ga joylang.`)) delivered++;
  } catch (e) {
    console.error("deliver story", e);
  }
  try {
    await tg("sendChatAction", { chat_id: chat, action: "upload_document" });
    const pdf = await renderExport(weddingId, { kind: "pdf", fmt: "a5", template: "", side: "front", bleed: true, marks: true, nup: false });
    if (await tgDocument(chat, pdf.buf, pdf.filename, pdf.mime, `🖨 ${names}\nChop etish uchun PDF (A5): 1-sahifa old, 2-sahifa orqa tomoni. 3 mm bleed va kesish belgilari bilan — bosmaxonaga shu faylni bering.`, {
      inline_keyboard: [[{ text: "🖨 Tayyor PDF faylni qog‘ozga chiqartirish", url: `${siteUrl()}/xizmatlar?tur=matbaa` }]],
    })) delivered++;
  } catch (e) {
    console.error("deliver pdf", e);
  }
  const shareText = `${w.groomName} va ${w.brideName}ning to‘yiga taklif etamiz! 💍`;
  await send(
    chat,
    `✅ ${names} — onlayn taklifnomangiz tayyor!\n\n🔗 ${url}\n\nHavolani mehmonlarga yuboring: sana, dastur, xarita va “Kelaman” tugmasi bor. Har bir mehmonga <b>ismi bilan</b> (“Hurmatli Alisher aka…”) alohida havola ham yasashingiz mumkin.`,
    {
      inline_keyboard: [
        [{ text: "📤 Mehmonlarga ulashish", url: `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(shareText)}` }],
        [appButton("✍️ Ism bilan taklifnoma yasash", `/kabinet/${w.id}/mehmonlar`)],
        [{ text: "🖨 Qog‘ozga chiqartirish (bosmaxonalar)", url: `${siteUrl()}/xizmatlar?tur=matbaa` }],
        [appButton("🧮 To‘y xarajatlarini hisoblash", `/kabinet/${w.id}/xarajatlar`)],
        [appButton("✏️ Taklifnomani tahrirlash", `/kabinet/${w.id}/taklifnoma`)],
      ],
    },
  );
  track("bot_files_delivered", { userId, weddingId, draftId }, { files: delivered });
}

type CalcDraft = { id: string; region: string | null; guestCount: number | null; level: string | null; weddingId: string | null; claimedById: string | null };

/** Calculator draft: create (or reuse) a wedding with region/level-scaled prices and send the full estimate. */
async function claimCalc(chat: number, userId: string, d: CalcDraft) {
  const region = d.region ?? "Toshkent shahri";
  const guests = d.guestCount ?? 300;
  const level = d.level ?? "ortacha";
  let weddingId = d.weddingId && d.claimedById === userId ? d.weddingId : null;
  if (weddingId && !(await db.wedding.findUnique({ where: { id: weddingId } }))) weddingId = null;
  if (!weddingId) {
    // an existing wedding of this user gets the estimate attached; otherwise a new one is created
    const own = await db.wedding.findFirst({ where: { members: { some: { userId, role: "OWNER" } } }, orderBy: { createdAt: "desc" } });
    if (own) weddingId = own.id;
    else {
      const w = await createWeddingRecord({ userId, groomName: "Kuyov", brideName: "Kelin", who: "kuyov", region, guestCount: guests, priceScale: scaleFor(region, level) });
      weddingId = w.id;
    }
  }
  await db.guestDraft.update({ where: { id: d.id }, data: { claimedById: userId, weddingId } });

  const est = estimate(region, guests, level);
  const lvl = LEVELS.find((l) => l.id === level)?.label ?? "";
  const lines = STAGES.map((s) => {
    const rows = est.rows.filter((r) => r.stage === s.id);
    if (!rows.length) return "";
    const sum = rows.reduce((a, r) => a + r.total, 0);
    return (
      `\n<b>${esc(s.title)}</b> — ${formatNumber(sum)}\n` +
      rows.map((r) => `• ${esc(r.title)}: ${formatNumber(r.total)}${r.unit === "PER_PERSON" ? ` <i>(${formatNumber(r.unitPrice)} × ${guests})</i>` : ""}`).join("\n")
    );
  }).join("\n");
  await send(
    chat,
    `🧮 <b>To‘y smetasi</b>\n${esc(region)} · ${guests} mehmon · ${esc(lvl)}\n${lines}\n\n💰 <b>Jami: ${formatNumber(est.total)} so‘m</b> (~$${formatNumber(est.usd)})\n\n<i>Narxlar taxminiy. Kabinetda har bir bandni o‘zingizga moslab o‘zgartiring, to‘langanlarini belgilang.</i>`,
    {
      inline_keyboard: [
        [appButton("📋 Smetani kabinetda ochish", `/kabinet/${weddingId}/xarajatlar`)],
        [appButton("💌 Bepul taklifnoma yaratish", "/")],
      ],
    },
  );
  await send(chat, "Menyu pastda 👇", mainKeyboard);
  return weddingId;
}
