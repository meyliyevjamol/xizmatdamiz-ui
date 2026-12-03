import "server-only";
import { createHmac, timingSafeEqual } from "crypto";
import type { TgUser } from "./bot/core";

/**
 * Validates Telegram Mini App initData (https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app).
 * Returns the Telegram user, or null when the signature is wrong or older than 24 h.
 */
export function verifyInitData(initData: string | null | undefined): { user: TgUser; startParam: string | null } | null {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token || !initData || initData.length > 4096) return null;
  const params = new URLSearchParams(initData);
  const hash = params.get("hash");
  if (!hash) return null;
  params.delete("hash");
  const check = [...params.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => `${k}=${v}`).join("\n");
  const secret = createHmac("sha256", "WebAppData").update(token).digest();
  const want = createHmac("sha256", secret).update(check).digest("hex");
  if (want.length !== hash.length || !timingSafeEqual(Buffer.from(want), Buffer.from(hash))) return null;
  const authDate = Number(params.get("auth_date") ?? 0);
  if (!authDate || Date.now() / 1000 - authDate > 86_400) return null;
  try {
    const user = JSON.parse(params.get("user") ?? "null") as TgUser | null;
    if (!user?.id) return null;
    return { user, startParam: params.get("start_param") };
  } catch {
    return null;
  }
}

export const safeNext = (n: unknown) => (typeof n === "string" && n.startsWith("/") && !n.startsWith("//") ? n : null);
