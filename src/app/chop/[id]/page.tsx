import { notFound } from "next/navigation";
import type { CSSProperties } from "react";
import { getWeddingFull, toCardData } from "@/lib/queries";
import { verifyRenderSig } from "@/lib/render";
import { findFormat, geometry, MARK_MM, nUpLayout, parseExportOpts, RENDER_W } from "@/lib/print-formats";
import { InvitationCard } from "@/components/invitation/card";
import { TEMPLATE_IDS } from "@/components/invitation/templates";

export const metadata = { title: "Taklifnoma", robots: { index: false } };

/** Bare page the headless renderer turns into a PDF (exact mm pages) or a PNG (#card). Signed, short-lived URLs only. */
export default async function RenderPage({ params, searchParams }: PageProps<"/chop/[id]">) {
  const { id } = await params;
  const sp = await searchParams;
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(sp)) if (typeof v === "string") q.set(k, v);
  const o = parseExportOpts(q);
  const f = findFormat(o?.fmt);
  if (!o || !f || !verifyRenderSig(id, q)) notFound();
  const w = await getWeddingFull(id);
  if (!w?.invitation) notFound();
  const data = toCardData(w, w.invitation);
  const template = TEMPLATE_IDS.includes(o.template) ? o.template : w.invitation.templateId;
  const g = geometry(f, o);

  if (o.kind === "png") {
    return (
      <>
        <style>{`html,body{margin:0;padding:0;background:#fff;min-height:0}`}</style>
        <div id="card" style={{ width: RENDER_W, height: g.renderH }}>
          <InvitationCard data={data} template={template} side={o.side} ratio={g.ratio} bleed={g.bleedFrac} brand={!!f.digital} />
        </div>
      </>
    );
  }

  const line = (s: CSSProperties, color = "#000"): CSSProperties => ({ position: "absolute", background: color, ...s });
  const T = 0.15; // mark thickness, mm

  if (o.nup) {
    const L = nUpLayout(f);
    const sheet = (side: "front" | "back") => (
      <div className="sheet" style={{ width: `${L.pw}mm`, height: `${L.ph}mm` }}>
        {Array.from({ length: L.rows }).flatMap((_, r) =>
          Array.from({ length: L.cols }).map((_, c) => {
            const col = side === "back" ? L.cols - 1 - c : c; // mirrored for duplex printing
            return (
              <div key={`${r}-${c}`} style={{ position: "absolute", left: `${L.ox + col * f.w}mm`, top: `${L.oy + r * f.h}mm`, width: `${f.w}mm` }}>
                <InvitationCard data={data} template={template} side={side} ratio={f.w / f.h} />
              </div>
            );
          }),
        )}
        {L.oy >= 3 && Array.from({ length: L.cols + 1 }).map((_, c) => {
          const x = L.ox + c * f.w;
          return [
            <div key={`t${c}`} style={line({ left: `${x - T / 2}mm`, top: 0, width: `${T}mm`, height: `${L.oy - 1}mm` }, "#999")} />,
            <div key={`b${c}`} style={line({ left: `${x - T / 2}mm`, bottom: 0, width: `${T}mm`, height: `${L.oy - 1}mm` }, "#999")} />,
          ];
        })}
        {L.ox >= 3 && Array.from({ length: L.rows + 1 }).map((_, r) => {
          const y = L.oy + r * f.h;
          return [
            <div key={`l${r}`} style={line({ top: `${y - T / 2}mm`, left: 0, height: `${T}mm`, width: `${L.ox - 1}mm` }, "#999")} />,
            <div key={`r${r}`} style={line({ top: `${y - T / 2}mm`, right: 0, height: `${T}mm`, width: `${L.ox - 1}mm` }, "#999")} />,
          ];
        })}
      </div>
    );
    return (
      <>
        <style>{`@page{size:${L.pw}mm ${L.ph}mm;margin:0}${BASE_CSS}`}</style>
        {sheet("front")}
        {sheet("back")}
      </>
    );
  }

  const m = o.marks && g.bleed ? MARK_MM : 0;
  const pw = g.fullW + m * 2;
  const ph = g.fullH + m * 2;
  const xs = [m + g.bleed, m + g.bleed + f.w];
  const ys = [m + g.bleed, m + g.bleed + f.h];
  const page = (side: "front" | "back") => (
    <div className="sheet" style={{ width: `${pw}mm`, height: `${ph}mm` }}>
      <div style={{ position: "absolute", left: `${m}mm`, top: `${m}mm`, width: `${g.fullW}mm` }}>
        <InvitationCard data={data} template={template} side={side} ratio={g.ratio} bleed={g.bleedFrac} />
      </div>
      {m > 0 &&
        xs.flatMap((x, i) => [
          <div key={`xt${i}`} style={line({ left: `${x - T / 2}mm`, top: 0, width: `${T}mm`, height: `${m - 1}mm` })} />,
          <div key={`xb${i}`} style={line({ left: `${x - T / 2}mm`, bottom: 0, width: `${T}mm`, height: `${m - 1}mm` })} />,
        ])}
      {m > 0 &&
        ys.flatMap((y, i) => [
          <div key={`yl${i}`} style={line({ top: `${y - T / 2}mm`, left: 0, height: `${T}mm`, width: `${m - 1}mm` })} />,
          <div key={`yr${i}`} style={line({ top: `${y - T / 2}mm`, right: 0, height: `${T}mm`, width: `${m - 1}mm` })} />,
        ])}
    </div>
  );
  return (
    <>
      <style>{`@page{size:${pw}mm ${ph}mm;margin:0}${BASE_CSS}`}</style>
      {page("front")}
      {page("back")}
    </>
  );
}

const BASE_CSS = `html,body{margin:0!important;padding:0!important;background:#fff!important;min-height:0!important;display:block!important}
.sheet{position:relative;overflow:hidden;break-after:page;page-break-after:always;background:#fff}
.sheet:last-of-type{break-after:auto;page-break-after:auto}
*{-webkit-print-color-adjust:exact;print-color-adjust:exact}`;
