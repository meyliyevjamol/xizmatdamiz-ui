export type ExpenseUnitT = "FIXED" | "PER_PERSON";
export type PayerT = "KUYOV" | "KELIN" | "UMUMIY";

export const STAGES = [
  { id: 1, title: "Fotiha va sovchilik", hint: "Unashtirish, sarpo, uzuklar" },
  { id: 2, title: "To‘ydan oldin", hint: "Sep, uy jihozlari, qiz bazmi, sabzi to‘g‘rar" },
  { id: 3, title: "To‘y kuni", hint: "Nahorgi osh, to‘yxona, musiqa, libos, foto" },
  { id: 4, title: "To‘ydan keyin", hint: "Kelin salom, charlar, asal oyi" },
] as const;

export const PAYERS: { id: PayerT; label: string; short: string }[] = [
  { id: "KUYOV", label: "Kuyov tomoni", short: "Kuyov" },
  { id: "KELIN", label: "Kelin tomoni", short: "Kelin" },
  { id: "UMUMIY", label: "Umumiy", short: "Umumiy" },
];

type Tpl = { stage: number; title: string; unit?: ExpenseUnitT; planned: number; payer?: PayerT };

/** Typical Uzbek wedding expenses. Prices are rough 2026 averages (Toshkent), user edits them. */
export const EXPENSE_TEMPLATES: Tpl[] = [
  { stage: 1, title: "Sovchilar uchun dasturxon", planned: 3_000_000, payer: "KELIN" },
  { stage: 1, title: "Fotiha to‘yi (osh va dasturxon)", planned: 15_000_000, payer: "KELIN" },
  { stage: 1, title: "Kelin uchun sarpo", planned: 10_000_000, payer: "KUYOV" },
  { stage: 1, title: "Kuyov uchun sarpo", planned: 5_000_000, payer: "KELIN" },
  { stage: 1, title: "Unashtirish uzugi", planned: 8_000_000, payer: "KUYOV" },
  { stage: 1, title: "Nikoh uzuklari (juft)", planned: 10_000_000, payer: "KUYOV" },
  { stage: 1, title: "Kelin uchun tilla taqinchoqlar", planned: 20_000_000, payer: "KUYOV" },

  { stage: 2, title: "Sep (ko‘rpa-to‘shak, idish-tovoq)", planned: 25_000_000, payer: "KELIN" },
  { stage: 2, title: "Yotoqxona mebeli", planned: 30_000_000, payer: "KELIN" },
  { stage: 2, title: "Maishiy texnika", planned: 20_000_000, payer: "KELIN" },
  { stage: 2, title: "Uy ta’miri va bezagi", planned: 10_000_000, payer: "KUYOV" },
  { stage: 2, title: "Qiz bazmi", planned: 8_000_000, payer: "KELIN" },
  { stage: 2, title: "Sabzi to‘g‘rar", planned: 3_000_000, payer: "KUYOV" },
  { stage: 2, title: "Taklifnomalar (dizayn va chop etish)", planned: 2_000_000 },
  { stage: 2, title: "Nikoh hujjatlari va FHDYo", planned: 500_000, payer: "KUYOV" },

  { stage: 3, title: "Nahorgi osh mahsulotlari (guruch, go‘sht, yog‘)", unit: "PER_PERSON", planned: 35_000, payer: "KUYOV" },
  { stage: 3, title: "Oshpaz va xizmatchilar", planned: 3_000_000, payer: "KUYOV" },
  { stage: 3, title: "Non, choy va shirinliklar (nahorgi osh)", unit: "PER_PERSON", planned: 8_000, payer: "KUYOV" },
  { stage: 3, title: "Karnay-surnay (nahorgi osh)", planned: 3_000_000, payer: "KUYOV" },
  { stage: 3, title: "To‘yxona va menyu", unit: "PER_PERSON", planned: 250_000, payer: "KUYOV" },
  { stage: 3, title: "Zal dekori va gullar", planned: 15_000_000 },
  { stage: 3, title: "Kelin-kuyov stoli bezagi", planned: 5_000_000 },
  { stage: 3, title: "To‘y torti", planned: 3_000_000 },
  { stage: 3, title: "Tamada / boshlovchi", planned: 8_000_000, payer: "KUYOV" },
  { stage: 3, title: "Xonanda / artist", planned: 15_000_000, payer: "KUYOV" },
  { stage: 3, title: "Karnay-surnay va doira (bazm)", planned: 4_000_000, payer: "KUYOV" },
  { stage: 3, title: "Raqs guruhi", planned: 5_000_000 },
  { stage: 3, title: "Foto va video operator", planned: 12_000_000 },
  { stage: 3, title: "Love story va dron suratga olish", planned: 4_000_000 },
  { stage: 3, title: "Kelinlik libosi", planned: 8_000_000, payer: "KUYOV" },
  { stage: 3, title: "Kuyov kostyumi", planned: 4_000_000, payer: "KUYOV" },
  { stage: 3, title: "Kelin saloni (soch va makiyaj)", planned: 3_000_000, payer: "KUYOV" },
  { stage: 3, title: "Kortej (avtomobillar)", planned: 5_000_000, payer: "KUYOV" },
  { stage: 3, title: "Kelin guldastasi", planned: 1_000_000, payer: "KUYOV" },
  { stage: 3, title: "Mehmonlarga sovg‘a (bonbonyerka)", unit: "PER_PERSON", planned: 15_000 },

  { stage: 4, title: "Kelin salom dasturxoni", planned: 8_000_000, payer: "KUYOV" },
  { stage: 4, title: "Kelin salom uchun milliy libos", planned: 4_000_000, payer: "KELIN" },
  { stage: 4, title: "Dutorchi / musiqachilar", planned: 2_000_000, payer: "KUYOV" },
  { stage: 4, title: "Charlar (kelin ko‘rdi)", planned: 6_000_000 },
  { stage: 4, title: "Asal oyi sayohati", planned: 15_000_000 },
];

export const EVENT_KINDS = [
  { id: "fotiha", label: "Fotiha to‘yi", time: "12:00" },
  { id: "qiz_bazmi", label: "Qiz bazmi", time: "18:00" },
  { id: "nahorgi_osh", label: "Nahorgi osh", time: "06:00" },
  { id: "nikoh", label: "Nikoh marosimi", time: "11:00" },
  { id: "bazm", label: "To‘y bazmi", time: "18:00" },
  { id: "kelin_salom", label: "Kelin salom", time: "10:00" },
  { id: "boshqa", label: "Boshqa tadbir", time: "12:00" },
] as const;

export function expenseTotal(x: { unit: string; planned: number }, guestCount: number) {
  return x.unit === "PER_PERSON" ? x.planned * guestCount : x.planned;
}

export function eventLabel(kind: string) {
  return EVENT_KINDS.find((k) => k.id === kind)?.label ?? "Tadbir";
}

export const STAGE_COLORS = ["#b3863e", "#d4b483", "#17463e", "#7fa89c"];

/* ───────── Family / access ───────── */

export type ScopeT = "PRIVATE" | "SIDE" | "SHARED";

export const SCOPES: { id: ScopeT; label: string; short: string; hint: string }[] = [
  { id: "PRIVATE", label: "Shaxsiy", short: "Shaxsiy", hint: "Faqat siz ko‘rasiz" },
  { id: "SIDE", label: "O‘z tomonim", short: "Tomon", hint: "Faqat sizning tomoningiz ko‘radi" },
  { id: "SHARED", label: "Umumiy", short: "Umumiy", hint: "Ikkala tomon ham ko‘radi" },
];

export function scopeOf(x: { payer?: string; side?: string; visibility: string }): ScopeT {
  if (x.visibility === "PRIVATE") return "PRIVATE";
  if ((x.payer ?? x.side) === "UMUMIY" || x.visibility === "SHARED") return "SHARED";
  return "SIDE";
}

export const WHO_OPTIONS = [
  { id: "kuyov", label: "Kuyovman", side: "KUYOV", relation: "Kuyov", couple: true },
  { id: "kelin", label: "Kelinman", side: "KELIN", relation: "Kelin", couple: true },
  { id: "kuyov_ota", label: "Kuyovning otasi", side: "KUYOV", relation: "Otasi", couple: false },
  { id: "kuyov_ona", label: "Kuyovning onasi", side: "KUYOV", relation: "Onasi", couple: false },
  { id: "kelin_ota", label: "Kelinning otasi", side: "KELIN", relation: "Otasi", couple: false },
  { id: "kelin_ona", label: "Kelinning onasi", side: "KELIN", relation: "Onasi", couple: false },
  { id: "kuyov_qarindosh", label: "Kuyov tomonidan qarindosh", side: "KUYOV", relation: "Qarindosh", couple: false },
  { id: "kelin_qarindosh", label: "Kelin tomonidan qarindosh", side: "KELIN", relation: "Qarindosh", couple: false },
] as const satisfies readonly { id: string; label: string; side: "KUYOV" | "KELIN"; relation: string; couple: boolean }[];

export const RELATIONS = [
  "Otasi", "Onasi", "Akasi", "Opasi", "Ukasi", "Singlisi", "Bobosi", "Buvisi",
  "Amakisi", "Tog‘asi", "Xolasi", "Ammasi", "Yangasi", "Pochchasi", "Do‘sti", "Qarindosh",
];

/* ───────── Tasks ───────── */

export const TASK_SUGGESTIONS: { stage: number; title: string }[] = [
  { stage: 1, title: "Sovchilarni qabul qilish" },
  { stage: 1, title: "Fotiha to‘yi sanasini kelishish" },
  { stage: 1, title: "Unashtirish va nikoh uzuklarini tanlash" },
  { stage: 1, title: "Sarpo ro‘yxatini tuzish" },
  { stage: 2, title: "To‘yxonani band qilish" },
  { stage: 2, title: "Taklifnoma dizaynini tanlash" },
  { stage: 2, title: "Mehmonlar ro‘yxatini tuzish" },
  { stage: 2, title: "Kelinlik libosini tanlash" },
  { stage: 2, title: "Foto va video operatorni kelishish" },
  { stage: 2, title: "Sabzi to‘g‘rarga odam chaqirish" },
  { stage: 3, title: "Oshpaz bilan menyuni kelishish" },
  { stage: 3, title: "Karnay-surnaychilarni band qilish" },
  { stage: 3, title: "Kortej mashinalarini tayyorlash" },
  { stage: 3, title: "Kelin salonini band qilish" },
  { stage: 3, title: "Tamada bilan dasturni kelishish" },
  { stage: 4, title: "Kelin salom dasturxonini tayyorlash" },
  { stage: 4, title: "Charlarga boriladigan uylar ro‘yxati" },
];

/* ───────── Services ───────── */

export const VENDOR_CATEGORIES = [
  { id: "toyxona", label: "To‘yxonalar", single: "To‘yxona", icon: "Building2", stage: 3, color: "#17463e" },
  { id: "oshpaz", label: "Oshpaz va osh", single: "Oshpaz", icon: "ChefHat", stage: 3, color: "#9a6b2f" },
  { id: "karnay", label: "Karnay-surnay", single: "Karnay-surnay", icon: "Music2", stage: 3, color: "#8b3a3a" },
  { id: "artist", label: "Xonanda va tamada", single: "Artist", icon: "Mic2", stage: 3, color: "#5b3a6b" },
  { id: "dekor", label: "Dekor va gullar", single: "Dekor", icon: "Flower2", stage: 3, color: "#b8837a" },
  { id: "foto", label: "Foto va video", single: "Foto/video", icon: "Camera", stage: 3, color: "#2e4a62" },
  { id: "libos", label: "Libos va kostyum", single: "Libos", icon: "Shirt", stage: 3, color: "#7a5b8c" },
  { id: "salon", label: "Kelin saloni", single: "Salon", icon: "Sparkles", stage: 3, color: "#c0707a" },
  { id: "kortej", label: "Kortej", single: "Kortej", icon: "Car", stage: 3, color: "#3d3d3d" },
  { id: "tort", label: "Tort va shirinlik", single: "Tort", icon: "CakeSlice", stage: 3, color: "#b3863e" },
  { id: "zargar", label: "Zargarlik", single: "Zargar", icon: "Gem", stage: 1, color: "#a08240" },
  { id: "matbaa", label: "Taklifnoma chop etish", single: "Matbaa", icon: "Printer", stage: 2, color: "#4a6b5d" },
] as const;

export type VendorCategoryId = (typeof VENDOR_CATEGORIES)[number]["id"];
export function vendorCategory(id: string) {
  return VENDOR_CATEGORIES.find((c) => c.id === id) ?? VENDOR_CATEGORIES[0];
}

export const REGIONS = [
  "Toshkent shahri", "Toshkent viloyati", "Samarqand", "Buxoro", "Andijon", "Farg‘ona", "Namangan",
  "Qashqadaryo", "Surxondaryo", "Xorazm", "Navoiy", "Jizzax", "Sirdaryo", "Qoraqalpog‘iston",
];

export const PRICE_UNITS: Record<string, string> = { FIXED: "", PER_PERSON: "kishi boshiga", PER_HOUR: "soatiga" };
