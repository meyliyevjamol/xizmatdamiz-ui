import "server-only";
import { db } from "../db";
import { tg } from "../telegram";
import { siteUrl } from "../queries";

export type TgUser = { id: number; first_name: string; last_name?: string; username?: string };
export type TgPhotoSize = { file_id: string; width: number; height: number; file_size?: number };
export type TgMessage = {
  message_id: number;
  chat: { id: number; type: string };
  from?: TgUser;
  text?: string;
  caption?: string;
  photo?: TgPhotoSize[];
  contact?: { phone_number: string; first_name: string; last_name?: string; user_id?: number };
};
export type TgCallback = { id: string; from: TgUser; data?: string; message?: TgMessage };
export type Update = { message?: TgMessage; callback_query?: TgCallback };

export const contactKeyboard = {
  keyboard: [[{ text: "📱 Telefon raqamni yuborish", request_contact: true }]],
  resize_keyboard: true,
  one_time_keyboard: true,
};
export const mainKeyboard = {
  keyboard: [[{ text: "💌 Taklifnomalarim" }, { text: "🧮 Xarajatlar" }], [{ text: "🏪 Xizmat qo‘shish" }]],
  resize_keyboard: true,
};

export const send = (chat_id: number | string, text: string, reply_markup?: unknown) =>
  tg("sendMessage", { chat_id, text, parse_mode: "HTML", disable_web_page_preview: true, reply_markup });

/** Finds the bot user's account or creates one (no phone needed). */
export async function ensureUser(from: TgUser) {
  const tgId = String(from.id);
  const found = await db.user.findUnique({ where: { telegramId: tgId } });
  if (found) return { user: found, created: false };
  const fullName = [from.first_name, from.last_name].filter(Boolean).join(" ").trim() || from.username || "Foydalanuvchi";
  const user = await db.user.create({ data: { fullName: fullName.slice(0, 80), telegramId: tgId } });
  return { user, created: true };
}

/** Telegram chats that receive “new vendor” cards: linked admin-panel accounts + legacy admin users. */
export async function adminChatIds() {
  const envAdmins = (process.env.ADMIN_PHONES ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  const [accounts, users] = await Promise.all([
    db.adminAccount.findMany({ where: { telegramId: { not: null } }, select: { telegramId: true } }),
    db.user.findMany({ where: { telegramId: { not: null }, OR: [{ isAdmin: true }, ...(envAdmins.length ? [{ phone: { in: envAdmins } }] : [])] }, select: { telegramId: true } }),
  ]);
  return [...new Set([...accounts, ...users].map((x) => x.telegramId!))];
}

/** Inline button that opens the site inside Telegram (Mini App) and signs the user in automatically. */
export function appButton(text: string, next: string) {
  return { text, web_app: { url: `${siteUrl()}/tg?next=${encodeURIComponent(next)}` } };
}

let menuSet = false;
/** Bot's bottom-left “Ochish” button opens the Mini App. Called once per server process (from /api/cron). */
export async function ensureMenuButton() {
  if (menuSet) return;
  const ok = await tg("setChatMenuButton", { menu_button: { type: "web_app", text: "Ochish", web_app: { url: `${siteUrl()}/tg` } } });
  menuSet = !!ok;
}
