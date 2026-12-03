import { EXPENSE_TEMPLATES, REGIONS } from "./wedding-data";

/** Rough regional price coefficients vs Toshkent shahri (adjust as real data comes in). */
export const REGION_COEF: Record<string, number> = {
  "Toshkent shahri": 1,
  "Toshkent viloyati": 0.85,
  Samarqand: 0.85,
  Buxoro: 0.8,
  Andijon: 0.8,
  "Farg‘ona": 0.8,
  Namangan: 0.8,
  Qashqadaryo: 0.75,
  Surxondaryo: 0.72,
  Xorazm: 0.75,
  Navoiy: 0.78,
  Jizzax: 0.72,
  Sirdaryo: 0.72,
  "Qoraqalpog‘iston": 0.7,
};

export const LEVELS = [
  { id: "ixcham", label: "Ixcham", hint: "Kerakli narsalar, tejamkor", k: 0.7 },
  { id: "ortacha", label: "O‘rtacha", hint: "Ko‘pchilik shunday qiladi", k: 1 },
  { id: "hashamatli", label: "Hashamatli", hint: "Eng yaxshi to‘yxona va artistlar", k: 1.6 },
] as const;
export type LevelId = (typeof LEVELS)[number]["id"];

export const USD_RATE = 12_900; // so‘m / $ — taxminiy

export const CALC_CATS = [
  { id: "toyxona", label: "To‘yxona va menyu", color: "#0b5d4b" },
  { id: "osh", label: "Nahorgi osh", color: "#e2a336" },
  { id: "media", label: "San’atkor va media", color: "#d0506a" },
  { id: "libos", label: "Libos va dekor", color: "#6a63d6" },
  { id: "boshqa", label: "Sep, uzuk va boshqalar", color: "#b4bab7" },
] as const;
export type CalcCat = (typeof CALC_CATS)[number]["id"];

export function catOf(title: string): CalcCat {
  const t = title.toLowerCase();
  if (/to‘yxona/.test(t)) return "toyxona";
  if (/nahorgi|oshpaz/.test(t)) return "osh";
  if (/tamada|xonanda|karnay|raqs|foto|love story|dutor|musiqa/.test(t)) return "media";
  if (/libos|kostyum|salon|dekor|stol|guldasta|tort/.test(t)) return "libos";
  return "boshqa";
}

export function scaleFor(region: string | null | undefined, level: string | null | undefined) {
  const r = REGION_COEF[region ?? ""] ?? 1;
  const l = LEVELS.find((x) => x.id === level)?.k ?? 1;
  return r * l;
}

/** Round to a "human" price (nearest 10k / 100k / 500k). */
export function roundPrice(n: number) {
  const step = n >= 10_000_000 ? 500_000 : n >= 1_000_000 ? 100_000 : 1_000;
  return Math.max(step, Math.round(n / step) * step);
}

export function estimate(region: string, guests: number, level: string) {
  const k = scaleFor(region, level);
  const rows = EXPENSE_TEMPLATES.map((e) => {
    const unit = e.unit === "PER_PERSON" ? roundPrice(e.planned * k) : roundPrice(e.planned * k);
    const total = e.unit === "PER_PERSON" ? unit * guests : unit;
    return { ...e, unitPrice: unit, total, cat: catOf(e.title) };
  });
  const total = rows.reduce((s, r) => s + r.total, 0);
  const byCat = CALC_CATS.map((c) => ({ ...c, sum: rows.filter((r) => r.cat === c.id).reduce((s, r) => s + r.total, 0) }));
  return { rows, total, byCat, usd: Math.round(total / USD_RATE) };
}

export const isRegion = (r: string | null | undefined) => !!r && REGIONS.includes(r);
