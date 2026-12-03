import "server-only";
import { createHash } from "crypto";

const TOKEN = process.env.TELEGRAM_BOT_TOKEN ?? "";
export const BOT_USERNAME = process.env.TELEGRAM_BOT_USERNAME ?? "xizmatdamiz24_bot";

export function telegramEnabled() {
  return TOKEN.length > 0;
}

/** Secret Telegram sends back in X-Telegram-Bot-Api-Secret-Token on every webhook call. */
export function webhookSecret() {
  return createHash("sha256").update(`tg-webhook:${process.env.AUTH_SECRET ?? ""}:${TOKEN}`).digest("hex").slice(0, 48);
}

export async function tg<T = unknown>(method: string, body: Record<string, unknown>): Promise<T | null> {
  if (!TOKEN) return null;
  try {
    const r = await fetch(`https://api.telegram.org/bot${TOKEN}/${method}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    const j = (await r.json()) as { ok: boolean; result: T; description?: string };
    if (!j.ok) console.error("telegram", method, j.description);
    return j.ok ? j.result : null;
  } catch (e) {
    console.error("telegram", method, e);
    return null;
  }
}

export async function tgPhoto(chatId: number | string, png: Buffer, caption: string, replyMarkup?: unknown) {
  if (!TOKEN) return;
  const form = new FormData();
  form.append("chat_id", String(chatId));
  form.append("caption", caption);
  form.append("parse_mode", "HTML");
  if (replyMarkup) form.append("reply_markup", JSON.stringify(replyMarkup));
  form.append("photo", new Blob([new Uint8Array(png)], { type: "image/png" }), "qr.png");
  try {
    await fetch(`https://api.telegram.org/bot${TOKEN}/sendPhoto`, { method: "POST", body: form });
  } catch (e) {
    console.error("telegram sendPhoto", e);
  }
}

export function esc(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/** Sends a file as a Telegram document. Returns true on success. */
export async function tgDocument(chatId: number | string, buf: Buffer, filename: string, mime: string, caption?: string, replyMarkup?: unknown) {
  if (!TOKEN) return false;
  const form = new FormData();
  form.append("chat_id", String(chatId));
  if (caption) {
    form.append("caption", caption);
    form.append("parse_mode", "HTML");
  }
  if (replyMarkup) form.append("reply_markup", JSON.stringify(replyMarkup));
  form.append("document", new Blob([new Uint8Array(buf)], { type: mime }), filename);
  try {
    const r = await fetch(`https://api.telegram.org/bot${TOKEN}/sendDocument`, { method: "POST", body: form });
    const j = (await r.json()) as { ok: boolean; description?: string };
    if (!j.ok) console.error("telegram sendDocument", j.description);
    return j.ok;
  } catch (e) {
    console.error("telegram sendDocument", e);
    return false;
  }
}

/** Downloads a file the user sent to the bot (photos for vendor sign-up). */
export async function tgDownload(fileId: string): Promise<Buffer | null> {
  const f = await tg<{ file_path?: string; file_size?: number }>("getFile", { file_id: fileId });
  if (!f?.file_path || (f.file_size ?? 0) > 8 * 1024 * 1024) return null;
  try {
    const r = await fetch(`https://api.telegram.org/file/bot${TOKEN}/${f.file_path}`);
    return r.ok ? Buffer.from(await r.arrayBuffer()) : null;
  } catch {
    return null;
  }
}
