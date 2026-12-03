import "server-only";
import { timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { SignJWT, jwtVerify } from "jose";
import { cache } from "react";
import { db } from "./db";

export const ADMIN_COOKIE = "xz_admin";
const secret = new TextEncoder().encode(`admin:${process.env.AUTH_SECRET ?? "dev-secret-change-me-please-32chars!!"}`);

/** The secret login page path segment (/boshqaruv/<key>). */
export function adminPathOk(key: string | undefined) {
  const want = process.env.ADMIN_PATH ?? "";
  if (want.length < 32 || !key || key.length !== want.length) return false;
  return timingSafeEqual(Buffer.from(key), Buffer.from(want));
}

export async function createAdminSession(adminId: string) {
  const token = await new SignJWT({ sub: adminId, adm: 1 }).setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime("12h").sign(secret);
  (await cookies()).set(ADMIN_COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", path: "/", maxAge: 60 * 60 * 12 });
}

export async function destroyAdminSession() {
  (await cookies()).delete(ADMIN_COOKIE);
}

export const getAdmin = cache(async () => {
  const token = (await cookies()).get(ADMIN_COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret);
    if (typeof payload.sub !== "string" || payload.adm !== 1) return null;
    return db.adminAccount.findUnique({ where: { id: payload.sub }, select: { id: true, login: true, telegramId: true } });
  } catch {
    return null;
  }
});

/** Admin pages/actions: without an admin session the panel simply doesn't exist (404). */
export async function requirePanel() {
  const a = await getAdmin();
  if (!a) notFound();
  return a;
}

// tiny in-memory brute-force guard for the login form
const tries = new Map<string, number[]>();
export function loginLimited(key: string) {
  const now = Date.now();
  const list = (tries.get(key) ?? []).filter((t) => now - t < 15 * 60_000);
  list.push(now);
  tries.set(key, list);
  if (tries.size > 2000) tries.clear();
  return list.length > 8;
}
