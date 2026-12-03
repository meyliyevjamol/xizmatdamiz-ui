import "server-only";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { db } from "./db";
import { SESSION_COOKIE, readSession, sessionCookieOptions, signSession } from "./session-token";

export { SESSION_COOKIE };

export async function createSession(userId: string) {
  (await cookies()).set(SESSION_COOKIE, await signSession(userId), sessionCookieOptions);
}

export async function destroySession() {
  (await cookies()).delete(SESSION_COOKIE);
}

export async function verifyToken(token: string | undefined) {
  return (await readSession(token))?.userId ?? null;
}

export const getUser = cache(async () => {
  const userId = await verifyToken((await cookies()).get(SESSION_COOKIE)?.value);
  if (!userId) return null;
  // visit counter: a new “visit” after 30 min of inactivity (fire-and-forget)
  const since = new Date(Date.now() - 30 * 60_000);
  void db.user
    .updateMany({ where: { id: userId, OR: [{ lastSeenAt: null }, { lastSeenAt: { lt: since } }] }, data: { lastSeenAt: new Date(), visitCount: { increment: 1 } } })
    .catch(() => {});
  return db.user.findUnique({ where: { id: userId }, select: { id: true, fullName: true, phone: true, isAdmin: true, telegramId: true } });
});

export async function requireUser() {
  const user = await getUser();
  if (!user) redirect("/kirish");
  return user;
}

/** Admin actions/pages: an admin-panel session (or a legacy admin user). Otherwise 404. */
export async function requireAdmin() {
  const { getAdmin } = await import("./admin-auth");
  const admin = await getAdmin();
  if (admin) return { id: admin.id, fullName: admin.login, phone: null as string | null, isAdmin: true, telegramId: admin.telegramId };
  const user = await getUser();
  if (!isAdminUser(user)) notFound();
  return user!;
}

export function normalizePhone(raw: string) {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 9) return `+998${digits}`;
  if (digits.length === 12 && digits.startsWith("998")) return `+${digits}`;
  return null;
}

/** Admin = User.isAdmin or phone listed in ADMIN_PHONES. */
export function isAdminUser(user: { isAdmin: boolean; phone: string | null } | null | undefined) {
  if (!user) return false;
  const envAdmins = (process.env.ADMIN_PHONES ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  return user.isAdmin || (!!user.phone && envAdmins.includes(user.phone));
}
