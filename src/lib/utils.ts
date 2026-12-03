import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** 12500000 -> "12 500 000" */
export function formatNumber(n: number | bigint | null | undefined) {
  if (n === null || n === undefined) return "0";
  const s = Math.round(Number(n)).toString();
  return s.replace(/\B(?=(\d{3})+(?!\d))/g, " ");
}

export function formatSum(n: number | bigint | null | undefined) {
  return `${formatNumber(n)} so‘m`;
}

/** Compact: 12 500 000 -> "12,5 mln" */
export function formatCompact(n: number) {
  const abs = Math.abs(n);
  if (abs >= 1_000_000_000) return `${trim(n / 1_000_000_000)} mlrd`;
  if (abs >= 1_000_000) return `${trim(n / 1_000_000)} mln`;
  if (abs >= 1_000) return `${trim(n / 1_000)} ming`;
  return String(Math.round(n));
}
function trim(v: number) {
  return (Math.round(v * 10) / 10).toString().replace(".", ",");
}

export function parseNumber(v: string): number {
  const n = Number(v.replace(/[^\d]/g, ""));
  return Number.isFinite(n) ? n : 0;
}

export const MONTHS = [
  "yanvar", "fevral", "mart", "aprel", "may", "iyun",
  "iyul", "avgust", "sentabr", "oktabr", "noyabr", "dekabr",
];
export const WEEKDAYS = ["yakshanba", "dushanba", "seshanba", "chorshanba", "payshanba", "juma", "shanba"];

/** Date (stored as UTC midnight) -> "14 iyun 2027" */
export function formatDate(d: Date | string | null | undefined, withWeekday = false) {
  if (!d) return "";
  const date = typeof d === "string" ? new Date(d) : d;
  const base = `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
  return withWeekday ? `${base}, ${WEEKDAYS[date.getUTCDay()]}` : base;
}

export function toDateInput(d: Date | string | null | undefined) {
  if (!d) return "";
  const date = typeof d === "string" ? new Date(d) : d;
  return date.toISOString().slice(0, 10);
}

export function fromDateInput(v: string | null | undefined): Date | null {
  if (!v) return null;
  const d = new Date(`${v}T00:00:00.000Z`);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function daysUntil(d: Date | string | null | undefined) {
  if (!d) return null;
  const date = typeof d === "string" ? new Date(d) : d;
  const now = new Date();
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((date.getTime() - today) / 86_400_000);
}

export function slugify(s: string) {
  const map: Record<string, string> = { "‘": "", "’": "", "'": "", "`": "", ʻ: "", ʼ: "" };
  return s
    .toLowerCase()
    .replace(/[‘’'`ʻʼ]/g, (c) => map[c] ?? "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
}

export function yandexMapUrl(lat: number, lng: number) {
  return `https://yandex.uz/maps/?pt=${lng},${lat}&z=17&l=map`;
}
export function googleMapUrl(lat: number, lng: number) {
  return `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
}

/** Try to pull coordinates from a pasted Google / Yandex maps link. */
export function coordsFromMapUrl(url: string): { lat: number; lng: number } | null {
  const tryPair = (a: string, b: string, swap = false) => {
    const x = parseFloat(a);
    const y = parseFloat(b);
    if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
    return swap ? { lat: y, lng: x } : { lat: x, lng: y };
  };
  let m = url.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
  if (m) return tryPair(m[1], m[2]);
  m = url.match(/[?&](?:q|query|ll)=(-?\d+\.\d+)(?:,|%2C)(-?\d+\.\d+)/i);
  if (m) {
    // yandex uses ll=lng,lat ; google uses q=lat,lng
    return /yandex/.test(url) ? tryPair(m[1], m[2], true) : tryPair(m[1], m[2]);
  }
  m = url.match(/[?&](?:pt|whatshere%5Bpoint%5D)=(-?\d+\.\d+)(?:,|%2C)(-?\d+\.\d+)/i);
  if (m) return tryPair(m[1], m[2], true);
  m = url.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/);
  if (m) return tryPair(m[1], m[2]);
  return null;
}

/** Only our own uploads may be used as images. */
export function isUploadUrl(u: string | null | undefined): u is string {
  return !!u && /^\/api\/files\/[\w.-]+$/.test(u);
}
