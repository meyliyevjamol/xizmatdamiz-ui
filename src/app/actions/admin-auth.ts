"use server";

import { randomBytes } from "crypto";
import bcrypt from "bcryptjs";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { adminPathOk, createAdminSession, destroyAdminSession, loginLimited, requirePanel } from "@/lib/admin-auth";
import { BOT_USERNAME } from "@/lib/telegram";

export type AdminFormState = { error?: string } | undefined;
export type PwState = { error?: string; ok?: boolean } | undefined;

const loginRe = /^[a-zA-Z0-9_.-]{3,32}$/;

async function ip() {
  return (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() ?? "?";
}

/** First visit of the secret link: create the admin login (only while no admin account exists). */
export async function setupAdmin(key: string, _: AdminFormState, fd: FormData): Promise<AdminFormState> {
  if (!adminPathOk(key)) return { error: "Havola noto‘g‘ri" };
  if (await db.adminAccount.count()) return { error: "Admin allaqachon yaratilgan — login bilan kiring" };
  const p = z
    .object({ login: z.string().regex(loginRe, "Login: 3–32 ta lotin harf/raqam"), password: z.string().min(10, "Parol kamida 10 belgi bo‘lsin"), password2: z.string() })
    .safeParse(Object.fromEntries(fd));
  if (!p.success) return { error: p.error.issues[0].message };
  if (p.data.password !== p.data.password2) return { error: "Parollar bir xil emas" };
  const a = await db.adminAccount.create({ data: { login: p.data.login, passwordHash: await bcrypt.hash(p.data.password, 12), lastLoginAt: new Date() } });
  await createAdminSession(a.id);
  redirect("/admin");
}

export async function loginAdmin(key: string, _: AdminFormState, fd: FormData): Promise<AdminFormState> {
  if (!adminPathOk(key)) return { error: "Havola noto‘g‘ri" };
  if (loginLimited(await ip())) return { error: "Juda ko‘p urinish. 15 daqiqadan so‘ng qayta urinib ko‘ring" };
  const login = String(fd.get("login") ?? "").trim();
  const password = String(fd.get("password") ?? "");
  const a = await db.adminAccount.findUnique({ where: { login } });
  const ok = await bcrypt.compare(password, a?.passwordHash ?? "$2a$12$invalidinvalidinvalidinvalidinvalidinvalidinvalidinvali");
  if (!a || !ok) return { error: "Login yoki parol noto‘g‘ri" };
  await db.adminAccount.update({ where: { id: a.id }, data: { lastLoginAt: new Date() } });
  await createAdminSession(a.id);
  redirect("/admin");
}

export async function logoutAdmin() {
  await destroyAdminSession();
  redirect("/");
}

export async function changeAdminPassword(_: PwState, fd: FormData): Promise<PwState> {
  const me = await requirePanel();
  const a = await db.adminAccount.findUnique({ where: { id: me.id } });
  const cur = String(fd.get("current") ?? "");
  const next = String(fd.get("password") ?? "");
  if (!a || !(await bcrypt.compare(cur, a.passwordHash))) return { error: "Joriy parol noto‘g‘ri" };
  if (next.length < 10) return { error: "Yangi parol kamida 10 belgi bo‘lsin" };
  if (next !== String(fd.get("password2") ?? "")) return { error: "Parollar bir xil emas" };
  await db.adminAccount.update({ where: { id: a.id }, data: { passwordHash: await bcrypt.hash(next, 12) } });
  return { ok: true };
}

/** Bot link for receiving “new vendor” notifications with approve buttons. */
export async function telegramLinkUrl() {
  const me = await requirePanel();
  const token = randomBytes(12).toString("hex");
  await db.adminAccount.update({ where: { id: me.id }, data: { linkToken: token } });
  return `https://t.me/${BOT_USERNAME}?start=admin_${token}`;
}

/** Telegram channel/group where newly approved vendors are announced (bot must be an admin there). */
export async function saveVendorChannel(raw: string) {
  await requirePanel();
  const v = raw.trim();
  const id = v ? (v.match(/t\.me\/([\w]+)/)?.[1] ? `@${v.match(/t\.me\/([\w]+)/)![1]}` : v.startsWith("@") || /^-?\d+$/.test(v) ? v : `@${v}`) : "";
  if (id) {
    const { tg } = await import("@/lib/telegram");
    const chat = await tg<{ id: number; title?: string }>("getChat", { chat_id: id });
    if (!chat) return { error: "Kanal topilmadi yoki bot u yerda admin emas" };
    const { setSetting } = await import("@/lib/settings");
    await setSetting("vendor_channel", String(chat.id));
    await setSetting("vendor_channel_title", chat.title ?? id);
    return { ok: true, title: chat.title ?? id };
  }
  const { setSetting } = await import("@/lib/settings");
  await setSetting("vendor_channel", null);
  await setSetting("vendor_channel_title", null);
  return { ok: true };
}
