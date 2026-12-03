/* Decorative SVGs for invitation templates. All sized by the parent (width in cqw). */

export function GirihStar({ color, size = 1, fill = "none" }: { color: string; size?: number; fill?: string }) {
  const s = 10 * size;
  return (
    <g>
      <rect x={-s} y={-s} width={s * 2} height={s * 2} fill={fill} stroke={color} strokeWidth="1" />
      <rect x={-s} y={-s} width={s * 2} height={s * 2} fill={fill} stroke={color} strokeWidth="1" transform="rotate(45)" />
    </g>
  );
}

/** Corner ornament for "naqsh": interlaced star with tendrils along the edges. */
export function NaqshCorner({ color, className, style }: { color: string; className?: string; style?: React.CSSProperties }) {
  return (
    <svg viewBox="0 0 80 80" className={className} style={style} aria-hidden>
      <g transform="translate(22 22)">
        <GirihStar color={color} size={1.25} />
        <GirihStar color={color} size={0.7} />
        <circle r="3" fill={color} />
      </g>
      <path d="M40 22 H76" stroke={color} strokeWidth="1" />
      <path d="M22 40 V76" stroke={color} strokeWidth="1" />
      <path d="M40 26 H62" stroke={color} strokeWidth="0.6" opacity="0.6" />
      <path d="M26 40 V62" stroke={color} strokeWidth="0.6" opacity="0.6" />
      <path d="M66 22 l4 -4 l4 4 l-4 4z" fill={color} />
      <path d="M22 66 l-4 4 l4 4 l4 -4z" fill={color} />
      <circle cx="46" cy="46" r="1.6" fill={color} opacity="0.7" />
    </svg>
  );
}

/** Central medallion with flanking rules. */
export function NaqshDivider({ color, className }: { color: string; className?: string }) {
  return (
    <svg viewBox="0 0 240 40" className={className} aria-hidden>
      <path d="M10 20 H96" stroke={color} strokeWidth="0.8" />
      <path d="M144 20 H230" stroke={color} strokeWidth="0.8" />
      <path d="M86 20 l5 -5 l5 5 l-5 5z" fill={color} />
      <path d="M144 20 l5 -5 l5 5 l-5 5z" fill={color} />
      <circle cx="6" cy="20" r="2" fill={color} />
      <circle cx="234" cy="20" r="2" fill={color} />
      <g transform="translate(120 20)">
        <GirihStar color={color} size={1.15} />
        <circle r="6.5" fill="none" stroke={color} strokeWidth="0.8" />
        <circle r="2.6" fill={color} />
      </g>
    </svg>
  );
}

export function NaqshMedallion({ color, className }: { color: string; className?: string }) {
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden>
      <g transform="translate(60 60)" fill="none" stroke={color}>
        {[0, 22.5].map((r) => (
          <g key={r} transform={`rotate(${r})`}>
            <rect x="-34" y="-34" width="68" height="68" strokeWidth="0.8" />
            <rect x="-34" y="-34" width="68" height="68" strokeWidth="0.8" transform="rotate(45)" />
          </g>
        ))}
        <circle r="30" strokeWidth="0.6" />
        <circle r="22" strokeWidth="1" />
        <g transform="scale(1.4)">
          <GirihStar color={color} size={0.9} />
        </g>
        <circle r="4" fill={color} stroke="none" />
      </g>
    </svg>
  );
}

/** Art-deco fan corner for "oltin". */
export function DecoCorner({ color, className, style }: { color: string; className?: string; style?: React.CSSProperties }) {
  return (
    <svg viewBox="0 0 80 80" className={className} style={style} aria-hidden fill="none" stroke={color}>
      <path d="M4 4 H76" strokeWidth="1.2" />
      <path d="M4 4 V76" strokeWidth="1.2" />
      <path d="M10 10 H56" strokeWidth="0.7" />
      <path d="M10 10 V56" strokeWidth="0.7" />
      {[14, 22, 30].map((r) => (
        <path key={r} d={`M${10 + r} 10 A${r} ${r} 0 0 1 10 ${10 + r}`} strokeWidth={r === 30 ? 1 : 0.6} />
      ))}
      {[15, 30, 45, 60, 75].map((a) => {
        const rad = (a * Math.PI) / 180;
        return (
          <path
            key={a}
            d={`M10 10 L${(10 + Math.cos(rad) * 30).toFixed(2)} ${(10 + Math.sin(rad) * 30).toFixed(2)}`}
            strokeWidth="0.5"
          />
        );
      })}
      <path d="M62 10 l3 -3 l3 3 l-3 3z" fill={color} />
      <path d="M10 62 l-3 3 l3 3 l3 -3z" fill={color} />
    </svg>
  );
}

export function DecoSunburst({ color, className }: { color: string; className?: string }) {
  const rays = Array.from({ length: 13 }, (_, i) => 180 + (i * 180) / 12);
  return (
    <svg viewBox="0 0 200 70" className={className} aria-hidden fill="none" stroke={color}>
      {rays.map((a) => {
        const rad = (a * Math.PI) / 180;
        return (
          <path
            key={a}
            d={`M${(100 + Math.cos(rad) * 22).toFixed(2)} ${(64 + Math.sin(rad) * 22).toFixed(2)} L${(100 + Math.cos(rad) * 58).toFixed(2)} ${(64 + Math.sin(rad) * 58).toFixed(2)}`}
            strokeWidth="0.7"
          />
        );
      })}
      <path d="M78 64 A22 22 0 0 1 122 64" strokeWidth="1.2" />
      <path d="M70 64 A30 30 0 0 1 130 64" strokeWidth="0.6" />
      <path d="M20 64 H180" strokeWidth="1" />
      <path d="M100 52 l4 4 l-4 4 l-4 -4z" fill={color} />
    </svg>
  );
}

export function DecoRule({ color, className }: { color: string; className?: string }) {
  return (
    <svg viewBox="0 0 200 12" className={className} aria-hidden fill="none" stroke={color}>
      <path d="M0 6 H84" strokeWidth="0.8" />
      <path d="M116 6 H200" strokeWidth="0.8" />
      <path d="M100 1 l5 5 l-5 5 l-5 -5z" fill={color} />
      <path d="M90 6 l3 -3 l3 3 l-3 3z" />
      <path d="M104 6 l3 -3 l3 3 l-3 3z" />
    </svg>
  );
}

/** Botanical sprig for "bog". */
export function FloralSprig({ leaf, flower, className, flip }: { leaf: string; flower: string; className?: string; flip?: boolean }) {
  const leaves = [
    { x: 26, y: 40, r: -35 },
    { x: 40, y: 33, r: 30 },
    { x: 54, y: 30, r: -25 },
    { x: 68, y: 28, r: 25 },
    { x: 146, y: 28, r: -25 },
    { x: 160, y: 30, r: 25 },
    { x: 174, y: 33, r: -30 },
    { x: 188, y: 40, r: 35 },
  ];
  return (
    <svg viewBox="0 0 214 64" className={className} style={flip ? { transform: "scaleY(-1)" } : undefined} aria-hidden>
      <path d="M8 52 C 40 30, 80 22, 107 26 C 134 22, 174 30, 206 52" fill="none" stroke={leaf} strokeWidth="1.1" />
      {leaves.map((l, i) => (
        <ellipse key={i} cx={l.x} cy={l.y} rx="8" ry="3.2" fill={leaf} opacity="0.85" transform={`rotate(${l.r} ${l.x} ${l.y})`} />
      ))}
      {[
        { cx: 107, cy: 24, s: 1.3 },
        { cx: 88, cy: 26, s: 0.85 },
        { cx: 126, cy: 26, s: 0.85 },
      ].map((f, i) => (
        <g key={i} transform={`translate(${f.cx} ${f.cy}) scale(${f.s})`}>
          {[0, 72, 144, 216, 288].map((a) => (
            <ellipse key={a} cx="0" cy="-6" rx="4.2" ry="6" fill={flower} opacity="0.9" transform={`rotate(${a})`} />
          ))}
          <circle r="2.6" fill={leaf} />
        </g>
      ))}
      <circle cx="78" cy="22" r="1.6" fill={flower} />
      <circle cx="136" cy="22" r="1.6" fill={flower} />
    </svg>
  );
}

/** Stylised tulip (lola) with leaves — Uzbek spring motif. */
export function TulipOrnament({ flower, leaf, className }: { flower: string; leaf: string; className?: string }) {
  const tulip = (x: number, s: number, r: number) => (
    <g transform={`translate(${x} 60) rotate(${r}) scale(${s})`}>
      <path d="M0 0 C 0 -14, 0 -26, 0 -34" stroke={leaf} strokeWidth="1.6" fill="none" />
      <path d="M0 -8 C -10 -14, -14 -24, -12 -30 C -6 -24, -2 -16, 0 -10z" fill={leaf} />
      <path d="M0 -12 C 10 -18, 14 -26, 12 -32 C 6 -26, 2 -20, 0 -14z" fill={leaf} opacity="0.85" />
      <path d="M0 -34 C -9 -36, -11 -48, -7 -56 L -3 -48 L 0 -58 L 3 -48 L 7 -56 C 11 -48, 9 -36, 0 -34z" fill={flower} />
    </g>
  );
  return (
    <svg viewBox="0 0 120 64" className={className} aria-hidden>
      {tulip(60, 1, 0)}
      {tulip(38, 0.72, -14)}
      {tulip(82, 0.72, 14)}
    </svg>
  );
}

/** Suzani rosette: concentric petals in a circle. */
export function SuzaniRosette({ color, soft, className, style }: { color: string; soft: string; className?: string; style?: React.CSSProperties }) {
  const petals = Array.from({ length: 12 }, (_, i) => i * 30);
  return (
    <svg viewBox="0 0 80 80" className={className} style={style} aria-hidden>
      <g transform="translate(40 40)">
        <circle r="36" fill={soft} />
        {petals.map((a) => (
          <ellipse key={a} cx="0" cy="-25" rx="6" ry="10" fill={color} opacity="0.9" transform={`rotate(${a})`} />
        ))}
        <circle r="17" fill={soft} stroke={color} strokeWidth="1.5" />
        {petals.map((a) => (
          <circle key={`d${a}`} cx="0" cy="-11" r="2.2" fill={color} transform={`rotate(${a + 15})`} />
        ))}
        <circle r="5" fill={color} />
      </g>
    </svg>
  );
}

/** Simple 8-point star with rays. */
export function StarOrnament({ color, className }: { color: string; className?: string }) {
  return (
    <svg viewBox="0 0 160 40" className={className} aria-hidden>
      <path d="M10 20 H62" stroke={color} strokeWidth="0.8" />
      <path d="M98 20 H150" stroke={color} strokeWidth="0.8" />
      <g transform="translate(80 20)">
        <path d="M0 -15 L4 -4 L15 0 L4 4 L0 15 L-4 4 L-15 0 L-4 -4z" fill={color} />
        <path d="M0 -9 L2.5 -2.5 L9 0 L2.5 2.5 L0 9 L-2.5 2.5 L-9 0 L-2.5 -2.5z" fill={color} opacity="0.5" transform="rotate(45)" />
      </g>
      <circle cx="68" cy="20" r="1.8" fill={color} />
      <circle cx="92" cy="20" r="1.8" fill={color} />
    </svg>
  );
}
