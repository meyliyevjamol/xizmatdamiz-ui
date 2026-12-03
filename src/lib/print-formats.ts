/** Print / digital formats shared by the print studio, the render page and the bot. */
export type Fmt = { id: string; name: string; w: number; h: number; desc: string; digital?: { w: number; h: number } };

export const PRINT_FORMATS: Fmt[] = [
  { id: "a5", name: "A5", w: 148, h: 210, desc: "148 × 210 mm · klassik" },
  { id: "a6", name: "A6", w: 105, h: 148, desc: "105 × 148 mm · ixcham" },
  { id: "10x15", name: "10 × 15", w: 100, h: 150, desc: "100 × 150 mm · foto" },
  { id: "euro", name: "Euro", w: 99, h: 210, desc: "99 × 210 mm · konvert" },
];
export const DIGITAL_FORMATS: Fmt[] = [
  { id: "story", name: "Story", w: 90, h: 160, desc: "1080 × 1920 px", digital: { w: 1080, h: 1920 } },
  { id: "post", name: "Post", w: 108, h: 135, desc: "1080 × 1350 px", digital: { w: 1080, h: 1350 } },
];
export const ALL_FORMATS = [...PRINT_FORMATS, ...DIGITAL_FORMATS];
export const findFormat = (id: string | null | undefined) => ALL_FORMATS.find((f) => f.id === id);

export const RENDER_W = 900; // css px of the card in PNG renders
export const DPI = 300;
export const MM_PER_IN = 25.4;
export const A4 = { w: 210, h: 297 };
export const MARK_MM = 8; // crop-mark margin around a bled card

export type ExportOpts = {
  kind: "pdf" | "png";
  fmt: string;
  template: string;
  side: "front" | "back"; // png only
  bleed: boolean;
  marks: boolean;
  nup: boolean;
};

/** Geometry for a format with options — same numbers on screen, in the render page and in the PDF. */
export function geometry(f: Fmt, o: Pick<ExportOpts, "bleed" | "nup">) {
  const bleed = f.digital || o.nup ? 0 : o.bleed ? 3 : 0;
  const fullW = f.w + bleed * 2;
  const fullH = f.h + bleed * 2;
  const ratio = fullW / fullH;
  return { bleed, fullW, fullH, ratio, bleedFrac: { x: bleed / fullW, y: bleed / fullH }, renderH: Math.round(RENDER_W / ratio) };
}

/** Best A4 n-up layout (portrait or landscape) for a card. */
export function nUpLayout(f: Fmt) {
  // Prefer a 5 mm margin; if that costs a card (A5 → 2, A6 → 4 per sheet), cards go edge to edge.
  const fit = (pw: number, ph: number) => {
    const loose = { cols: Math.floor((pw - 10) / f.w), rows: Math.floor((ph - 10) / f.h) };
    const tight = { cols: Math.floor(pw / f.w), rows: Math.floor(ph / f.h) };
    return { ...(tight.cols * tight.rows > loose.cols * loose.rows ? tight : loose), pw, ph };
  };
  const p = fit(A4.w, A4.h);
  const l = fit(A4.h, A4.w);
  const best = p.cols * p.rows >= l.cols * l.rows ? p : l;
  return { ...best, ox: (best.pw - best.cols * f.w) / 2, oy: (best.ph - best.rows * f.h) / 2 };
}

export function parseExportOpts(q: URLSearchParams | Record<string, unknown>): ExportOpts | null {
  const get = (k: string) => (q instanceof URLSearchParams ? q.get(k) : typeof q[k] === "string" ? (q[k] as string) : null);
  const f = findFormat(get("fmt"));
  const kind = get("kind") === "png" ? "png" : get("kind") === "pdf" ? "pdf" : null;
  if (!f || !kind) return null;
  if (kind === "pdf" && f.digital) return null;
  return {
    kind,
    fmt: f.id,
    template: get("template") ?? "",
    side: get("side") === "back" ? "back" : "front",
    bleed: get("bleed") !== "0",
    marks: get("marks") !== "0",
    nup: get("nup") === "1",
  };
}

export function exportQuery(o: ExportOpts) {
  return new URLSearchParams({ kind: o.kind, fmt: o.fmt, template: o.template, side: o.side, bleed: o.bleed ? "1" : "0", marks: o.marks ? "1" : "0", nup: o.nup ? "1" : "0" }).toString();
}
