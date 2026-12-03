export type FontStyle = "script" | "serif" | "caps" | "sans";
export type FontDef = { id: string; label: string; css: string; style: FontStyle; scale: number };

/** Fonts for the couple's names. `scale` evens out optical size differences. */
export const FONTS: FontDef[] = [
  { id: "vibes", label: "Nafis", css: "var(--font-vibes)", style: "script", scale: 1 },
  { id: "alex", label: "Qo‘lyozma", css: "var(--font-alex)", style: "script", scale: 1 },
  { id: "pinyon", label: "Saroy", css: "var(--font-pinyon)", style: "script", scale: 0.8 },
  { id: "dancing", label: "Quvnoq", css: "var(--font-dancing)", style: "script", scale: 0.82 },
  { id: "cormorant", label: "Klassik", css: "var(--font-cormorant)", style: "serif", scale: 1 },
  { id: "playfair", label: "Jurnal", css: "var(--font-playfair)", style: "serif", scale: 0.86 },
  { id: "cinzel", label: "Rim", css: "var(--font-cinzel)", style: "caps", scale: 0.9 },
  { id: "marcellus", label: "Deko", css: "var(--font-marcellus)", style: "caps", scale: 1 },
  { id: "montserrat", label: "Zamonaviy", css: "var(--font-montserrat)", style: "sans", scale: 0.85 },
];

export const FONT_IDS = FONTS.map((f) => f.id);
