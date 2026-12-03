import type { CSSProperties } from "react";
import { DecoCorner, DecoRule, DecoSunburst, FloralSprig, NaqshCorner, NaqshDivider, NaqshMedallion, StarOrnament, SuzaniRosette, TulipOrnament } from "./ornaments";
import type { Theme } from "./templates";

/** Top ornament for a theme. Width is controlled by the caller. */
export function TopArt({ t, className }: { t: Theme; className?: string }) {
  switch (t.ornament) {
    case "medallion":
      return <NaqshMedallion color={t.accent} className={className} />;
    case "sunburst":
      return <DecoSunburst color={t.accent} className={className} />;
    case "sprig":
      return <FloralSprig leaf={t.leaf ?? "#93a38a"} flower={t.accent} className={className} />;
    case "tulip":
      return <TulipOrnament flower={t.accent} leaf={t.leaf ?? "#5f7d4f"} className={className} />;
    case "rosette":
      return <SuzaniRosette color={t.accent} soft={t.accentSoft} className={className} />;
    case "star":
      return <StarOrnament color={t.accent} className={className} />;
    default:
      return null;
  }
}

/** relative widths (cqw on cards, px factor on pages) */
export const TOP_ART_WIDTH: Record<Theme["ornament"], number> = { medallion: 13, sunburst: 34, sprig: 44, tulip: 30, rosette: 14, star: 36, none: 0 };

export function DividerArt({ t, className, style }: { t: Theme; className?: string; style?: CSSProperties }) {
  switch (t.divider) {
    case "naqsh":
      return <div style={style} className={className}><NaqshDivider color={t.accent} className="block w-full" /></div>;
    case "deco":
      return <div style={style} className={className}><DecoRule color={t.accent} className="block w-full" /></div>;
    case "heart":
      return (
        <div style={{ display: "flex", alignItems: "center", gap: "0.5em", color: t.accent, ...style }} className={className}>
          <span style={{ flex: 1, height: 1, background: t.line }} />
          <span style={{ fontFamily: "var(--font-vibes)", lineHeight: 1 }}>♥</span>
          <span style={{ flex: 1, height: 1, background: t.line }} />
        </div>
      );
    case "dots":
      return (
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "0.45em", ...style }} className={className}>
          {[0.5, 0.75, 1, 0.75, 0.5].map((s, i) => (
            <span key={i} style={{ width: `${0.38 * s}em`, height: `${0.38 * s}em`, borderRadius: 99, background: i % 2 ? t.accent : (t.bands?.[i] ?? t.accent) }} />
          ))}
        </div>
      );
    default:
      return <div style={{ height: 1, background: t.dark ? t.accent : t.ink, opacity: 0.6, ...style }} className={className} />;
  }
}

/** Frame overlay. `u` is the unit size (e.g. "1cqw" on cards, "4px" on pages). */
export function FrameArt({ t, u }: { t: Theme; u: string }) {
  const U = (n: number) => `calc(${u} * ${n})`;
  const abs = (s: CSSProperties): CSSProperties => ({ position: "absolute", pointerEvents: "none", ...s });
  switch (t.frame) {
    case "naqsh":
      return (
        <>
          <div style={abs({ inset: U(4.6), border: `${U(0.32)} solid ${t.accent}` })} />
          <div style={abs({ inset: U(6), border: `${U(0.12)} solid ${t.accent}`, opacity: 0.7 })} />
          {[
            { left: U(3.2), top: U(3.2) },
            { right: U(3.2), top: U(3.2), transform: "scaleX(-1)" },
            { left: U(3.2), bottom: U(3.2), transform: "scaleY(-1)" },
            { right: U(3.2), bottom: U(3.2), transform: "scale(-1,-1)" },
          ].map((pos, i) => (
            <NaqshCorner key={i} color={t.accent} style={abs({ width: U(16), ...pos })} />
          ))}
        </>
      );
    case "deco":
      return (
        <>
          <div style={abs({ inset: U(5.6), border: `${U(0.12)} solid ${t.accent}`, opacity: 0.55 })} />
          {[
            { left: U(3), top: U(3) },
            { right: U(3), top: U(3), transform: "scaleX(-1)" },
            { left: U(3), bottom: U(3), transform: "scaleY(-1)" },
            { right: U(3), bottom: U(3), transform: "scale(-1,-1)" },
          ].map((pos, i) => (
            <DecoCorner key={i} color={t.accent} style={abs({ width: U(19), ...pos })} />
          ))}
        </>
      );
    case "floral":
      return <div style={abs({ inset: U(4.5), border: `${U(0.14)} solid ${t.line}`, borderRadius: U(3) })} />;
    case "arch":
      return (
        <>
          <div style={abs({ inset: U(5), border: `${U(0.3)} solid ${t.accent}`, borderRadius: `50% 50% ${U(2)} ${U(2)} / ${U(38)} ${U(38)} ${U(2)} ${U(2)}` })} />
          <div style={abs({ inset: U(6.6), border: `${U(0.12)} solid ${t.accent}`, opacity: 0.6, borderRadius: `50% 50% ${U(1.4)} ${U(1.4)} / ${U(36)} ${U(36)} ${U(1.4)} ${U(1.4)}` })} />
        </>
      );
    case "ikat": {
      const bands = t.bands ?? [t.accent];
      const g = `repeating-linear-gradient(90deg, ${bands.map((c, i) => `${c} ${i * 8}%, ${c} ${(i + 1) * 8}%`).join(", ")})`;
      const zig = `linear-gradient(135deg, transparent 33%, ${t.bg} 33% 66%, transparent 66%) 0 0 / ${U(3)} ${U(3)}`;
      return (
        <>
          <div style={abs({ left: 0, right: 0, top: 0, height: U(7), background: g })} />
          <div style={abs({ left: 0, right: 0, top: U(5.5), height: U(3), background: zig })} />
          <div style={abs({ left: 0, right: 0, bottom: 0, height: U(7), background: g })} />
          <div style={abs({ left: 0, right: 0, bottom: U(5.5), height: U(3), background: zig, transform: "scaleY(-1)" })} />
          <div style={abs({ left: U(5), right: U(5), top: U(11), bottom: U(11), border: `${U(0.12)} solid ${t.line}` })} />
        </>
      );
    }
    case "suzani":
      return (
        <>
          <div style={abs({ inset: U(5), border: `${U(0.25)} solid ${t.accent}`, borderRadius: U(1.5) })} />
          {[
            { left: U(1.5), top: U(1.5) },
            { right: U(1.5), top: U(1.5) },
            { left: U(1.5), bottom: U(1.5) },
            { right: U(1.5), bottom: U(1.5) },
          ].map((pos, i) => (
            <SuzaniRosette key={i} color={t.accent} soft={t.bg} style={abs({ width: U(10), ...pos })} />
          ))}
        </>
      );
    case "double":
      return (
        <>
          <div style={abs({ inset: U(4), border: `${U(0.3)} solid ${t.accent}`, opacity: 0.9 })} />
          <div style={abs({ inset: U(5.4), border: `${U(0.1)} solid ${t.accent}`, opacity: 0.6 })} />
        </>
      );
    default:
      return <div style={abs({ inset: U(5), border: `${U(0.12)} solid ${t.line}` })} />;
  }
}
