import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "./db";
import { fromDateInput } from "./utils";

export type VendorFilters = {
  category?: string;
  region?: string;
  district?: string;
  date?: string;
  guests?: number;
  q?: string;
  sort?: "rating" | "price_asc" | "price_desc";
};

export async function listVendors(f: VendorFilters, limit = 60) {
  const where: Prisma.VendorWhereInput = { isActive: true, status: "APPROVED" };
  if (f.category) where.category = f.category;
  if (f.region) where.region = f.region;
  if (f.region && f.district) where.district = f.district;
  if (f.q) where.OR = [{ name: { contains: f.q, mode: "insensitive" } }, { description: { contains: f.q, mode: "insensitive" } }];
  const date = fromDateInput(f.date);
  if (date) where.busyDates = { none: { date } };
  if (f.guests && f.guests > 0) {
    where.AND = [{ OR: [{ capacityMax: null }, { capacityMax: { gte: f.guests } }] }];
  }
  const orderBy: Prisma.VendorOrderByWithRelationInput[] =
    f.sort === "price_asc" ? [{ priceFrom: "asc" }] : f.sort === "price_desc" ? [{ priceFrom: "desc" }] : [{ isVerified: "desc" }, { rating: "desc" }];
  const rows = await db.vendor.findMany({ where, orderBy, take: limit });
  return rows.map(serializeVendor);
}

export function serializeVendor(v: Awaited<ReturnType<typeof db.vendor.findFirst>> & {}) {
  return {
    id: v.id,
    slug: v.slug,
    name: v.name,
    category: v.category,
    region: v.region,
    district: v.district,
    address: v.address,
    lat: v.lat,
    lng: v.lng,
    phone: v.phone,
    telegram: v.telegram,
    instagram: v.instagram,
    description: v.description,
    priceFrom: Number(v.priceFrom),
    priceUnit: v.priceUnit,
    capacityMin: v.capacityMin,
    capacityMax: v.capacityMax,
    rating: v.rating,
    reviews: v.reviews,
    coverImage: v.coverImage,
    images: v.images,
    tags: v.tags,
    isVerified: v.isVerified,
    isDemo: v.isDemo,
    isActive: v.isActive,
  };
}
export type VendorCardData = ReturnType<typeof serializeVendor>;

export async function getVendor(slug: string) {
  const v = await db.vendor.findUnique({
    where: { slug },
    include: { packages: { orderBy: { order: "asc" } }, busyDates: { where: { date: { gte: new Date(Date.now() - 86_400_000) } }, orderBy: { date: "asc" } } },
  });
  if (!v || v.status !== "APPROVED") return null;
  return {
    ...serializeVendor(v),
    packages: v.packages.map((p) => ({ id: p.id, name: p.name, description: p.description, price: Number(p.price), unit: p.unit })),
    busyDates: v.busyDates.map((b) => b.date.toISOString().slice(0, 10)),
  };
}
export type VendorFull = NonNullable<Awaited<ReturnType<typeof getVendor>>>;

export function parseFilters(sp: Record<string, string | string[] | undefined>): VendorFilters {
  const s = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : undefined);
  const guests = Number(s("mehmon"));
  const sort = s("saralash");
  return {
    category: s("tur"),
    region: s("hudud"),
    district: s("tuman"),
    date: s("sana"),
    guests: Number.isFinite(guests) && guests > 0 ? guests : undefined,
    q: s("q"),
    sort: sort === "arzon" ? "price_asc" : sort === "qimmat" ? "price_desc" : "rating",
  };
}

/** Approved vendors per category for the category picker (respects region/district, ignores the category itself). */
export async function categoryCounts(f: Pick<VendorFilters, "region" | "district">) {
  const where: Prisma.VendorWhereInput = { isActive: true, status: "APPROVED" };
  if (f.region) where.region = f.region;
  if (f.region && f.district) where.district = f.district;
  const rows = await db.vendor.groupBy({ by: ["category"], where, _count: { _all: true } });
  return Object.fromEntries(rows.map((r) => [r.category, r._count._all])) as Record<string, number>;
}
