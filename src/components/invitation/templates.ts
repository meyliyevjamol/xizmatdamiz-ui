import { FONTS, type FontDef } from "./fonts";

export type TemplateId = string;
export type Frame = "naqsh" | "deco" | "floral" | "line" | "arch" | "ikat" | "suzani" | "double";
export type Ornament = "medallion" | "sunburst" | "sprig" | "tulip" | "rosette" | "star" | "none";
export type Divider = "naqsh" | "deco" | "heart" | "line" | "dots";

export type Theme = {
  id: TemplateId;
  name: string;
  tagline: string;
  bg: string;
  bgImage?: string;
  surface: string;
  ink: string;
  muted: string;
  accent: string;
  accentSoft: string;
  line: string;
  dark: boolean;
  frame: Frame;
  ornament: Ornament;
  divider: Divider;
  /** small headline line ("Nikoh to‘yimizga taklif etamiz") */
  headlineFont: string;
  headlineCase: "upper" | "normal";
  headlineItalic?: boolean;
  headColor: string;
  displayFont: string;
  bodyFont: string;
  bodyItalic: boolean;
  defaultFont: string;
  btnBg: string;
  btnInk: string;
  cardGrad: string;
  leaf?: string;
  bands?: string[];
};

const CORM = "var(--font-cormorant)";
const MARC = "var(--font-marcellus)";
const MONT = "var(--font-montserrat)";

const base = (t: Omit<Theme, "btnBg" | "btnInk" | "cardGrad" | "headColor" | "surface"> & Partial<Theme>): Theme => ({
  surface: t.dark ? "rgba(255,255,255,0.05)" : "#ffffff",
  headColor: t.accent,
  btnBg: t.accent,
  btnInk: t.dark ? t.bg : "#ffffff",
  cardGrad: `linear-gradient(135deg, ${t.dark ? t.accent : t.ink}, ${t.dark ? "#6b5228" : t.accent})`,
  ...t,
});

export const THEME_LIST: Theme[] = [
  base({
    id: "naqsh", name: "Naqsh", tagline: "Milliy girih, zumrad va oltin",
    bg: "#f6efe2", bgImage: "radial-gradient(120% 80% at 50% 0%, #fbf6ec 0%, #f3eadb 70%)", surface: "#fbf7ef",
    ink: "#173f38", muted: "#6c6253", accent: "#a9803f", accentSoft: "#e9dcc2", line: "#d9c7a4",
    dark: false, frame: "naqsh", ornament: "medallion", divider: "naqsh",
    headlineFont: CORM, headlineCase: "upper", displayFont: CORM, bodyFont: CORM, bodyItalic: true, defaultFont: "vibes",
  }),
  base({
    id: "oltin", name: "Oltin kecha", tagline: "To‘q fon, oltin hal, art-deko",
    bg: "#0f1a21", bgImage: "radial-gradient(90% 60% at 50% 0%, #1b2b35 0%, #0f1a21 65%, #0b1318 100%)",
    ink: "#f2e7d0", muted: "#a9a08f", accent: "#d3ac63", accentSoft: "#3a3a2c", line: "#6e5a35",
    dark: true, frame: "deco", ornament: "sunburst", divider: "deco",
    headlineFont: MARC, headlineCase: "upper", displayFont: MARC, bodyFont: CORM, bodyItalic: true, defaultFont: "marcellus",
  }),
  base({
    id: "atlas", name: "Atlas", tagline: "Marg‘ilon atlasi ranglari",
    bg: "#fff8ef", ink: "#3b1f4a", muted: "#7a6a7f", accent: "#b0246a", accentSoft: "#f6dbe7", line: "#e8cbd8",
    dark: false, frame: "ikat", ornament: "star", divider: "dots",
    bands: ["#b0246a", "#e0a526", "#2a5ea8", "#2e8b57", "#e0a526", "#b0246a"],
    headlineFont: MONT, headlineCase: "upper", displayFont: "var(--font-playfair)", bodyFont: CORM, bodyItalic: true, defaultFont: "playfair",
  }),
  base({
    id: "suzani", name: "Suzani", tagline: "Kashta gullari, anor rang",
    bg: "#f7efe3", bgImage: "radial-gradient(110% 70% at 50% 0%, #fbf5ec 0%, #f4e8d8 70%)",
    ink: "#5a1f1f", muted: "#86685d", accent: "#a8322d", accentSoft: "#f1d9cc", line: "#d9b9a4",
    dark: false, frame: "suzani", ornament: "rosette", divider: "dots",
    headlineFont: CORM, headlineCase: "upper", displayFont: CORM, bodyFont: CORM, bodyItalic: true, defaultFont: "pinyon",
  }),
  base({
    id: "lola", name: "Lola", tagline: "Bahor lolasi, oq va qizil",
    bg: "#fffdf9", ink: "#2f3b2f", muted: "#6f7a6c", accent: "#c0392b", accentSoft: "#f8dcd7", line: "#e6d9cf",
    dark: false, frame: "line", ornament: "tulip", divider: "heart", leaf: "#5f7d4f",
    headlineFont: CORM, headlineCase: "normal", headlineItalic: true, displayFont: CORM, bodyFont: CORM, bodyItalic: true, defaultFont: "dancing",
  }),
  base({
    id: "zumrad", name: "Zumrad", tagline: "Zumrad fon, oltin naqsh",
    bg: "#0f2e28", bgImage: "radial-gradient(100% 70% at 50% 0%, #1a4a40 0%, #0f2e28 65%, #0a201c 100%)",
    ink: "#f1e6cf", muted: "#a8b5a8", accent: "#d4b06a", accentSoft: "#2d4a3c", line: "#5f6b45",
    dark: true, frame: "naqsh", ornament: "medallion", divider: "naqsh",
    headlineFont: "var(--font-cinzel)", headlineCase: "upper", displayFont: "var(--font-cinzel)", bodyFont: CORM, bodyItalic: true, defaultFont: "cinzel",
  }),
  base({
    id: "bog", name: "Bog‘", tagline: "Nafis gullar, pushti ohang",
    bg: "#fbf3ef", bgImage: "radial-gradient(100% 70% at 50% 100%, #f6e6df 0%, #fbf3ef 60%)", surface: "#fffaf7",
    ink: "#5b3a37", muted: "#8d6f69", accent: "#b8837a", accentSoft: "#f1dcd5", line: "#e4c8bf",
    dark: false, frame: "floral", ornament: "sprig", divider: "heart", leaf: "#93a38a",
    headlineFont: CORM, headlineCase: "normal", headlineItalic: true, displayFont: CORM, bodyFont: CORM, bodyItalic: true, defaultFont: "vibes",
  }),
  base({
    id: "ravoq", name: "Ravoq", tagline: "Ravoq shakli, pudra rang",
    bg: "#fbeff0", ink: "#5e3a44", muted: "#8f6f77", accent: "#c4868f", accentSoft: "#f5dde0", line: "#e9c7cc",
    dark: false, frame: "arch", ornament: "sprig", divider: "heart", leaf: "#a7b59c",
    headlineFont: CORM, headlineCase: "upper", displayFont: CORM, bodyFont: CORM, bodyItalic: true, defaultFont: "alex",
  }),
  base({
    id: "osmon", name: "Osmon", tagline: "Havorang, kumush, tinch",
    bg: "#eef3f7", ink: "#24384f", muted: "#6b7d90", accent: "#7d97b3", accentSoft: "#dbe5ee", line: "#c9d6e2",
    dark: false, frame: "arch", ornament: "star", divider: "line",
    headlineFont: MONT, headlineCase: "upper", displayFont: CORM, bodyFont: CORM, bodyItalic: true, defaultFont: "cormorant",
  }),
  base({
    id: "shom", name: "Shom", tagline: "Shafaq ranglari, zamonaviy",
    bg: "#f9d6c4", bgImage: "linear-gradient(165deg, #ffe0cc 0%, #f6bccb 52%, #cdb9e6 100%)", surface: "rgba(255,255,255,0.55)",
    ink: "#4a2c3f", muted: "#7a5a6a", accent: "#a14f6b", accentSoft: "#f3d1dc", line: "rgba(255,255,255,0.7)",
    dark: false, frame: "line", ornament: "sunburst", divider: "line",
    headlineFont: MONT, headlineCase: "upper", displayFont: "var(--font-playfair)", bodyFont: MONT, bodyItalic: false, defaultFont: "montserrat",
  }),
  base({
    id: "qoraoq", name: "Qora-oq", tagline: "Qat’iy, hashamatli",
    bg: "#121212", ink: "#f5f5f5", muted: "#a3a3a3", accent: "#e8e8e8", accentSoft: "#2a2a2a", line: "#4a4a4a",
    dark: true, frame: "double", ornament: "none", divider: "line",
    headlineFont: MONT, headlineCase: "upper", displayFont: "var(--font-playfair)", bodyFont: CORM, bodyItalic: true, defaultFont: "playfair",
    cardGrad: "linear-gradient(135deg, #3a3a3a, #111)",
  }),
  base({
    id: "minimal", name: "Minimal", tagline: "Toza oq, katta harflar",
    bg: "#ffffff", surface: "#fafaf8", ink: "#171615", muted: "#7d776f", accent: "#9b8b74", accentSoft: "#efebe5", line: "#dcd6cc",
    dark: false, frame: "line", ornament: "none", divider: "line",
    headlineFont: "var(--font-manrope)", headlineCase: "upper", displayFont: CORM, bodyFont: "var(--font-manrope)", bodyItalic: false, defaultFont: "cormorant",
    headColor: "#7d776f", btnBg: "#171615",
  }),
];

export const THEMES: Record<string, Theme> = Object.fromEntries(THEME_LIST.map((t) => [t.id, t]));
export const TEMPLATE_IDS = THEME_LIST.map((t) => t.id);

export function getTheme(id: string | null | undefined): Theme {
  return THEMES[id ?? "naqsh"] ?? THEMES.naqsh;
}

/** Font used for the couple's names: user's choice, or the template default. */
export function nameFont(t: Theme, fontId: string | null | undefined): FontDef {
  return FONTS.find((f) => f.id === fontId) ?? FONTS.find((f) => f.id === t.defaultFont) ?? FONTS[0];
}
