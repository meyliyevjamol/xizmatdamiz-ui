import { db } from "@/lib/db";
import { getUser } from "@/lib/auth";
import { parseExportOpts } from "@/lib/print-formats";
import { RenderError, renderExport } from "@/lib/render";
import { esc, tgDocument, telegramEnabled } from "@/lib/telegram";

async function prepare(req: Request, id: string) {
  const user = await getUser();
  if (!user) return { error: Response.json({ error: "Avval tizimga kiring" }, { status: 401 }) };
  const member = await db.weddingMember.findUnique({ where: { weddingId_userId: { weddingId: id, userId: user.id } } });
  if (!member) return { error: Response.json({ error: "Ruxsat yo‘q" }, { status: 403 }) };
  const o = parseExportOpts(new URL(req.url).searchParams);
  if (!o) return { error: Response.json({ error: "Noto‘g‘ri so‘rov" }, { status: 400 }) };
  return { user, o };
}

/** Download: GET /api/export/:id?kind=pdf|png&fmt=a5&... */
export async function GET(req: Request, ctx: RouteContext<"/api/export/[id]">) {
  const { id } = await ctx.params;
  const p = await prepare(req, id);
  if (p.error) return p.error;
  try {
    const { buf, filename, mime } = await renderExport(id, p.o);
    return new Response(new Uint8Array(buf), {
      headers: {
        "content-type": mime,
        "content-length": String(buf.length),
        "content-disposition": `attachment; filename="${filename}"`,
        "cache-control": "private, no-store",
      },
    });
  } catch (e) {
    if (!(e instanceof RenderError)) console.error("export", e);
    return Response.json({ error: e instanceof RenderError ? e.message : "Xatolik" }, { status: 500 });
  }
}

/** Send the same file to the user's Telegram chat (works inside the Telegram in-app browser). */
export async function POST(req: Request, ctx: RouteContext<"/api/export/[id]">) {
  const { id } = await ctx.params;
  const p = await prepare(req, id);
  if (p.error) return p.error;
  if (!telegramEnabled() || !p.user.telegramId) {
    return Response.json({ error: "Hisobingiz Telegram bilan bog‘lanmagan. Telegram orqali kiring." }, { status: 400 });
  }
  // PNG of a print format with ?both=1 sends the front and the back as two images.
  const both = p.o.kind === "png" && new URL(req.url).searchParams.get("both") === "1";
  const sides = both ? (["front", "back"] as const) : [p.o.side];
  try {
    for (const side of sides) {
      const { buf, filename, mime, wedding } = await renderExport(id, { ...p.o, side });
      const names = `<b>${esc(wedding.groomName)} & ${esc(wedding.brideName)}</b>`;
      const caption =
        p.o.kind === "pdf"
          ? `🖨 ${names}\nChop etish uchun PDF: 1-sahifa old tomoni, 2-sahifa orqa tomoni. Bosmaxonaga shu faylni bering.`
          : both
            ? `🖼 ${names} — ${side === "front" ? "old tomoni" : "orqa tomoni"} (PNG, 300 DPI)`
            : `📱 ${names} — taklifnoma rasmi`;
      const ok = await tgDocument(p.user.telegramId, buf, filename, mime, caption);
      if (!ok) return Response.json({ error: "Telegram'ga yuborib bo‘lmadi. Botni oching va /start bosing." }, { status: 502 });
    }
    return Response.json({ ok: true });
  } catch (e) {
    if (!(e instanceof RenderError)) console.error("export tg", e);
    return Response.json({ error: e instanceof RenderError ? e.message : "Xatolik" }, { status: 500 });
  }
}
