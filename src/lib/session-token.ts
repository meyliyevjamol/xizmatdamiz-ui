import { SignJWT, jwtVerify } from "jose";

/** Session JWT helpers shared by server code (lib/auth) and the request proxy (no next/headers here). */
export const SESSION_COOKIE = "xz_session";
/** The device stays signed in for a year and the term restarts on visits (see proxy.ts). */
export const SESSION_DAYS = 365;
/** Re-issue the cookie when it is older than this — keeps active users signed in forever. */
export const RENEW_AFTER_DAYS = 3;

const secret = new TextEncoder().encode(process.env.AUTH_SECRET ?? "dev-secret-change-me-please-32chars!!");

export const sessionCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: 60 * 60 * 24 * SESSION_DAYS,
};

export function signSession(userId: string) {
  return new SignJWT({ sub: userId }).setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime(`${SESSION_DAYS}d`).sign(secret);
}

export async function readSession(token: string | undefined): Promise<{ userId: string; issuedAt: number } | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret);
    return typeof payload.sub === "string" ? { userId: payload.sub, issuedAt: (payload.iat ?? 0) * 1000 } : null;
  } catch {
    return null;
  }
}
