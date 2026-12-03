import { randomBytes } from "crypto";
import { db } from "@/lib/db";
import { createSession } from "@/lib/auth";
import { BOT_USERNAME, telegramEnabled } from "@/lib/telegram";

/** POST → start a login request, returns bot deep link. */
export async function POST() {
  if (!telegramEnabled()) return Response.json({ error: "Telegram sozlanmagan" }, { status: 503 });
  const id = randomBytes(18).toString("base64url");
  await db.loginToken.deleteMany({ where: { expiresAt: { lt: new Date(Date.now() - 86_400_000) } } });
  await db.loginToken.create({ data: { id, expiresAt: new Date(Date.now() + 10 * 60_000) } });
  return Response.json({ token: id, url: `https://t.me/${BOT_USERNAME}?start=login_${id}` });
}

/** GET ?t=token → poll; when confirmed, sets the session cookie. */
export async function GET(req: Request) {
  const t = new URL(req.url).searchParams.get("t") ?? "";
  const lt = t ? await db.loginToken.findUnique({ where: { id: t } }) : null;
  if (!lt || lt.expiresAt < new Date()) return Response.json({ status: "EXPIRED" });
  if (lt.status === "CONFIRMED" && lt.userId) {
    const used = await db.loginToken.updateMany({ where: { id: t, status: "CONFIRMED" }, data: { status: "USED" } });
    if (used.count === 1) {
      await createSession(lt.userId);
      return Response.json({ status: "OK" });
    }
  }
  return Response.json({ status: lt.status === "USED" ? "EXPIRED" : "PENDING" });
}
