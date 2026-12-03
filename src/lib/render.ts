import "server-only";
import { createHash, createHmac, timingSafeEqual } from "crypto";
import { db } from "./db";
import { slugify } from "./utils";
import { exportQuery, findFormat, geometry, DPI, MM_PER_IN, RENDER_W, type ExportOpts } from "./print-formats";
import { TEMPLATE_IDS } from "@/components/invitation/templates";

const RENDERER = process.env.RENDERER_URL ?? "http://xizmatdamiz24-renderer:3100";
const SECRET = process.env.AUTH_SECRET ?? "dev-secret-change-me-please-32chars!!";

function sign(s: string) {
  return createHmac("sha256", `render:${SECRET}`).update(s).digest("hex").slice(0, 40);
}

/** Short-lived signed path of the render page (renderer has no session cookie). */
export function signedRenderPath(weddingId: string, o: ExportOpts) {
  const exp = Math.floor(Date.now() / 1000) + 120;
  const q = `${exportQuery(o)}&exp=${exp}`;
  return `/chop/${weddingId}?${q}&sig=${sign(`${weddingId}?${q}`)}`;
}

export function verifyRenderSig(weddingId: string, q: URLSearchParams) {
  const sig = q.get("sig") ?? "";
  const exp = Number(q.get("exp") ?? 0);
  if (!exp || exp < Date.now() / 1000) return false;
  const rest = new URLSearchParams(q);
  rest.delete("sig");
  const want = sign(`${weddingId}?${rest.toString()}`);
  return sig.length === want.length && timingSafeEqual(Buffer.from(sig), Buffer.from(want));
}

export class RenderError extends Error {}

/** Renders a wedding's invitation into a PDF or PNG via the headless-Chromium renderer. */
export async function renderExport(weddingId: string, o: ExportOpts) {
  const w = await db.wedding.findUnique({ where: { id: weddingId }, include: { invitation: true } });
  if (!w?.invitation) throw new RenderError("Taklifnoma hali yaratilmagan");
  const f = findFormat(o.fmt);
  if (!f) throw new RenderError("Noto‘g‘ri format");
  if (!TEMPLATE_IDS.includes(o.template)) o = { ...o, template: w.invitation.templateId };
  const g = geometry(f, o);
  const targetW = f.digital ? f.digital.w : (g.fullW / MM_PER_IN) * DPI;

  const r = await fetch(`${RENDERER}/render`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-render-secret": createHash("sha256").update(`renderer:${SECRET}`).digest("hex") },
    body: JSON.stringify({ path: signedRenderPath(weddingId, o), kind: o.kind, width: RENDER_W, height: g.renderH, scale: targetW / RENDER_W }),
    signal: AbortSignal.timeout(60000),
  }).catch((e) => {
    console.error("renderer", e);
    return null;
  });
  if (!r?.ok) throw new RenderError("Faylni tayyorlashda xatolik, birozdan so‘ng qayta urinib ko‘ring");
  const buf = Buffer.from(await r.arrayBuffer());

  const base = slugify(`${w.groomName}-${w.brideName}`) || "taklifnoma";
  const filename =
    o.kind === "pdf"
      ? `${base}-${f.id}${o.nup ? "-A4" : g.bleed ? "-bleed" : ""}.pdf`
      : `${base}-${f.id}${f.digital ? "" : o.side === "front" ? "-old" : "-orqa"}.png`;
  return { buf, filename, mime: o.kind === "pdf" ? "application/pdf" : "image/png", wedding: w };
}
