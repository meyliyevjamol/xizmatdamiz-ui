import type { CSSProperties } from "react";
import { MONTHS, WEEKDAYS } from "@/lib/utils";
import { QrSvg } from "./qr";
import { getTheme, nameFont, type Theme } from "./templates";
import type { FontDef } from "./fonts";
import { DividerArt, FrameArt, TOP_ART_WIDTH, TopArt } from "./theme-art";
import type { CardData, CardEvent } from "./types";

type Props = {
  data: CardData;
  template: string;
  side: "front" | "back";
  /** width / height of the full card (including bleed) */
  ratio: number;
  /** bleed as fraction of width / height — content stays inside */
  bleed?: { x: number; y: number };
  className?: string;
  /** small "made with" line at the very bottom (digital story/post images) */
  brand?: boolean;
  style?: CSSProperties;
};

/** Print/preview card. Everything is sized in container-query units so it scales to any pixel size. */
export function InvitationCard({ data, template, side, ratio, bleed, className, style, brand }: Props) {
  const t = getTheme(template);
  const f = nameFont(t, data.fontId);
  return (
    <div
      className={className}
      style={{
        position: "relative",
        width: "100%",
        aspectRatio: String(ratio),
        containerType: "inline-size",
        background: t.bg,
        backgroundImage: t.bgImage,
        color: t.ink,
        overflow: "hidden",
        ...style,
      }}
    >
      <div
        style={{
          position: "absolute",
          left: `${(bleed?.x ?? 0) * 100}%`,
          right: `${(bleed?.x ?? 0) * 100}%`,
          top: `${(bleed?.y ?? 0) * 100}%`,
          bottom: `${(bleed?.y ?? 0) * 100}%`,
          containerType: "inline-size",
        }}
      >
        <FrameArt t={t} u="1cqw" />
        {side === "front" ? <Front t={t} f={f} data={data} compact={ratio > 0.74} tall={ratio < 0.6} /> : <Back t={t} f={f} data={data} />}
        {brand && (
          <div style={{ position: "absolute", left: 0, right: 0, bottom: "2.2cqw", textAlign: "center", fontFamily: "var(--font-manrope)", fontSize: "2.3cqw", letterSpacing: "0.04em", color: t.muted, opacity: 0.9 }}>
            Xizmatdamiz24.uz da 2 daqiqada yasaldi
          </div>
        )}
      </div>
    </div>
  );
}

function mainEvent(events: CardEvent[]) {
  return events.find((e) => e.kind === "bazm") ?? events[events.length - 1] ?? null;
}

function Front({ t, f, data, compact, tall }: { t: Theme; f: FontDef; data: CardData; compact: boolean; tall: boolean }) {
  const photo = data.photoUrl;
  const showMessage = !compact && !(photo && !tall);
  const date = data.weddingDate ? new Date(data.weddingDate) : null;
  const ev = mainEvent(data.events);
  const ikat = t.frame === "ikat";
  const headline: CSSProperties = {
    fontFamily: t.headlineFont,
    fontSize: t.headlineCase === "upper" ? "2.6cqw" : "4.2cqw",
    letterSpacing: t.headlineCase === "upper" ? "0.2em" : "0.01em",
    textTransform: t.headlineCase === "upper" ? "uppercase" : "none",
    fontStyle: t.headlineItalic ? "italic" : "normal",
    color: t.headColor,
    fontWeight: 500,
    lineHeight: 1.4,
  };
  const topW = TOP_ART_WIDTH[t.ornament];

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "space-between",
        textAlign: "center",
        padding: ikat ? "15cqw 12cqw 15cqw" : t.frame === "arch" ? "17cqw 12cqw 11.5cqw" : t.ornament === "none" ? "15cqw 12cqw 12cqw" : "12cqw 12cqw 11.5cqw",
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "2.4cqw", width: "100%" }}>
        {photo ? (
          <ArchPhoto src={photo} t={t} w={tall ? 40 : compact ? 22 : 27} />
        ) : (
          topW > 0 && (
            <div style={{ width: `${topW}cqw` }}>
              <TopArt t={t} className="block w-full" />
            </div>
          )
        )}
        <div style={headline}>{data.headline}</div>
      </div>

      <Names t={t} f={f} groom={data.groomName} bride={data.brideName} />

      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "2.6cqw", width: "100%" }}>
        <DividerArt t={t} style={{ width: "40cqw", fontSize: "5cqw" }} />
        {date && <DateBlock t={t} date={date} time={ev?.time ?? null} />}
        {ev?.placeName && (
          <div style={{ fontFamily: t.bodyFont, fontSize: "3.4cqw", lineHeight: 1.3, color: t.ink, fontWeight: 600 }}>{ev.placeName}</div>
        )}
        {showMessage && (
          <p
            style={{
              fontFamily: t.bodyFont,
              fontSize: t.bodyItalic ? "3.2cqw" : "2.7cqw",
              lineHeight: 1.45,
              color: t.ink,
              opacity: 0.88,
              fontStyle: t.bodyItalic ? "italic" : "normal",
              maxWidth: "68cqw",
              margin: 0,
            }}
          >
            {data.message}
          </p>
        )}
        {data.hosts && (
          <div style={{ fontFamily: t.headlineFont, fontSize: "2.4cqw", letterSpacing: "0.14em", textTransform: "uppercase", color: t.headColor, lineHeight: 1.5 }}>
            {data.hosts}
          </div>
        )}
      </div>
    </div>
  );
}

export function Names({ t, f, groom, bride }: { t: Theme; f: FontDef; groom: string; bride: string }) {
  const k = f.scale;
  if (f.style === "script") {
    return (
      <div style={{ fontFamily: f.css, color: t.ink, lineHeight: 1, display: "flex", flexDirection: "column", alignItems: "center" }}>
        <span style={{ fontSize: `${12.5 * k}cqw` }}>{groom}</span>
        <span style={{ fontSize: `${6.5 * k}cqw`, color: t.accent, margin: "0.2cqw 0" }}>&amp;</span>
        <span style={{ fontSize: `${12.5 * k}cqw` }}>{bride}</span>
      </div>
    );
  }
  if (f.style === "caps" || f.style === "sans") {
    const sans = f.style === "sans";
    return (
      <div style={{ fontFamily: f.css, color: t.ink, display: "flex", flexDirection: "column", alignItems: "center", gap: "1.5cqw" }}>
        <span style={{ fontSize: `${8.6 * k}cqw`, letterSpacing: sans ? "0.22em" : "0.12em", textTransform: "uppercase", lineHeight: 1, fontWeight: sans ? 600 : 400 }}>{groom}</span>
        <span style={{ fontFamily: "var(--font-vibes)", fontSize: "8cqw", color: t.accent, lineHeight: 0.9 }}>&amp;</span>
        <span style={{ fontSize: `${8.6 * k}cqw`, letterSpacing: sans ? "0.22em" : "0.12em", textTransform: "uppercase", lineHeight: 1, fontWeight: sans ? 600 : 400 }}>{bride}</span>
      </div>
    );
  }
  return (
    <div style={{ fontFamily: f.css, color: t.ink, display: "flex", flexDirection: "column", alignItems: "center" }}>
      <span style={{ fontSize: `${11 * k}cqw`, fontWeight: 500, lineHeight: 1, letterSpacing: "-0.01em" }}>{groom}</span>
      <span style={{ fontFamily: "var(--font-cormorant)", fontSize: "13cqw", fontStyle: "italic", color: t.accent, lineHeight: 0.85 }}>&amp;</span>
      <span style={{ fontSize: `${11 * k}cqw`, fontWeight: 500, lineHeight: 1, letterSpacing: "-0.01em" }}>{bride}</span>
    </div>
  );
}

function DateBlock({ t, date, time }: { t: Theme; date: Date; time: string | null }) {
  const edge = t.dark ? t.accent : t.frame === "line" && t.ornament === "none" ? t.ink : t.accent;
  const side: CSSProperties = {
    fontFamily: t.headlineFont,
    fontSize: "2.6cqw",
    letterSpacing: "0.14em",
    textTransform: "uppercase",
    color: t.ink,
    padding: "1.2cqw 0.5cqw",
    whiteSpace: "nowrap",
    borderTop: `0.15cqw solid ${edge}`,
    borderBottom: `0.15cqw solid ${edge}`,
    minWidth: "19cqw",
    fontWeight: 600,
  };
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "3cqw" }}>
      <div style={side}>{WEEKDAYS[date.getUTCDay()]}</div>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
        <span style={{ fontFamily: t.displayFont, fontSize: "4.2cqw", letterSpacing: "0.1em", textTransform: "uppercase", color: t.accent, lineHeight: 1 }}>{MONTHS[date.getUTCMonth()]}</span>
        <span style={{ fontFamily: t.displayFont, fontSize: "11cqw", fontWeight: 600, lineHeight: 1, color: t.ink }}>{date.getUTCDate()}</span>
        <span style={{ fontFamily: t.displayFont, fontSize: "4cqw", letterSpacing: "0.18em", color: t.ink, lineHeight: 1.1 }}>{date.getUTCFullYear()}</span>
      </div>
      <div style={side}>{time ? `soat ${time}` : " "}</div>
    </div>
  );
}

function Back({ t, f, data }: { t: Theme; f: FontDef; data: CardData }) {
  const script = f.style === "script";
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        textAlign: "center",
        padding: t.frame === "ikat" ? "15cqw 13cqw 15cqw" : t.frame === "arch" ? "18cqw 13cqw 12cqw" : "14cqw 13cqw 12cqw",
        gap: "4cqw",
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "2cqw" }}>
        <div
          style={{
            fontFamily: f.css,
            fontSize: script ? `${8.5 * f.scale}cqw` : "6cqw",
            color: t.ink,
            lineHeight: 1.1,
            whiteSpace: "nowrap",
            letterSpacing: script ? 0 : "0.12em",
            textTransform: script || f.style === "serif" ? "none" : "uppercase",
            fontStyle: f.style === "serif" ? "italic" : "normal",
          }}
        >
          To‘y dasturi
        </div>
        <DividerArt t={t} style={{ width: "38cqw", fontSize: "4.5cqw" }} />
      </div>

      <div style={{ display: "flex", flexDirection: "column", width: "100%", flex: 1, justifyContent: "center" }}>
        {data.events.slice(0, 4).map((e, i) => (
          <ScheduleRow key={i} t={t} e={e} first={i === 0} />
        ))}
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: "4cqw", textAlign: "left" }}>
        <div style={{ width: "19cqw", padding: "1.4cqw", background: t.dark ? t.ink : "#fff", borderRadius: "1.2cqw" }}>
          <QrSvg value={data.url} color={t.dark ? t.bg : t.ink} className="block w-full" />
        </div>
        <div style={{ fontFamily: t.bodyFont, fontSize: "2.9cqw", lineHeight: 1.4, color: t.muted, maxWidth: "40cqw" }}>
          <div style={{ color: t.ink, fontWeight: 700, fontSize: "3.2cqw" }}>Onlayn taklifnoma</div>
          Xarita, manzil va javob qoldirish uchun QR kodni skanerlang
        </div>
      </div>
    </div>
  );
}

function ScheduleRow({ t, e, first }: { t: Theme; e: CardEvent; first: boolean }) {
  const d = e.date ? new Date(e.date) : null;
  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "20cqw 1fr",
        gap: "4cqw",
        alignItems: "start",
        textAlign: "left",
        padding: "3.4cqw 0",
        borderTop: first ? "none" : `0.12cqw solid ${t.line}`,
      }}
    >
      <div style={{ textAlign: "right" }}>
        <div style={{ fontFamily: t.displayFont, fontSize: "7cqw", lineHeight: 1, color: t.accent, fontWeight: 600 }}>{e.time ?? "—"}</div>
        {d && (
          <div style={{ fontFamily: t.bodyFont, fontSize: "2.6cqw", color: t.muted, marginTop: "0.8cqw", textTransform: "uppercase", letterSpacing: "0.1em" }}>
            {d.getUTCDate()} {MONTHS[d.getUTCMonth()]}
          </div>
        )}
      </div>
      <div style={{ fontFamily: t.bodyFont }}>
        <div style={{ fontSize: "4.2cqw", fontWeight: 700, color: t.ink, lineHeight: 1.15, fontFamily: t.displayFont }}>{e.title}</div>
        {e.placeName && <div style={{ fontSize: "3.3cqw", color: t.ink, marginTop: "0.8cqw", lineHeight: 1.3 }}>{e.placeName}</div>}
        {e.address && <div style={{ fontSize: "2.9cqw", color: t.muted, marginTop: "0.4cqw", lineHeight: 1.35 }}>{e.address}</div>}
      </div>
    </div>
  );
}

/** Couple photo in an arch (ravoq) frame. Width in cqw. */
export function ArchPhoto({ src, t, w }: { src: string; t: Theme; w: number }) {
  return (
    <div
      style={{
        width: `${w}cqw`,
        aspectRatio: "0.8",
        borderRadius: `${w / 2}cqw ${w / 2}cqw 1.2cqw 1.2cqw`,
        padding: "0.9cqw",
        border: `0.35cqw solid ${t.accent}`,
        boxSizing: "border-box",
        flexShrink: 0,
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt=""
        style={{ width: "100%", height: "100%", objectFit: "cover", display: "block", borderRadius: `${w / 2}cqw ${w / 2}cqw 0.6cqw 0.6cqw` }}
      />
    </div>
  );
}
