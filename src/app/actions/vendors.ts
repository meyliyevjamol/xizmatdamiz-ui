"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { can, requireMember } from "@/lib/access";
import { fromDateInput, slugify } from "@/lib/utils";
import { vendorCategory, type ScopeT } from "@/lib/wedding-data";
import { DEMO_VENDORS } from "@/lib/demo-vendors";

export async function addVendorToWedding(weddingId: string, vendorId: string, packageId: string | null, scope: ScopeT) {
  const { member } = await requireMember(weddingId);
  if (!can.edit(member)) return { error: "Sizda tahrirlash huquqi yo‘q" };
  const vendor = await db.vendor.findUnique({ where: { id: vendorId }, include: { packages: true } });
  if (!vendor) return { error: "Xizmat topilmadi" };
  const pkg = packageId ? vendor.packages.find((p) => p.id === packageId) : null;
  const unit = (pkg?.unit ?? vendor.priceUnit) === "PER_PERSON" ? "PER_PERSON" : "FIXED";
  const last = await db.expenseItem.findFirst({ where: { weddingId }, orderBy: { order: "desc" }, select: { order: true } });
  await db.expenseItem.create({
    data: {
      weddingId,
      stage: vendorCategory(vendor.category).stage,
      title: `${vendor.name}${pkg ? ` — ${pkg.name}` : ""}`,
      unit,
      planned: pkg?.price ?? vendor.priceFrom,
      vendorId: vendor.id,
      createdById: member.userId,
      order: (last?.order ?? 0) + 1,
      ...(scope === "SHARED" ? { payer: "UMUMIY" as const, visibility: "SHARED" as const } : { payer: member.side, visibility: scope }),
    },
  });
  revalidatePath(`/kabinet/${weddingId}`, "layout");
  return { ok: true };
}

/* ───────── Admin ───────── */

const vendorSchema = z.object({
  name: z.string().trim().min(2).max(120),
  slug: z.string().trim().max(80).optional(),
  category: z.string(),
  region: z.string().min(2),
  district: z.string().trim().max(80).nullable().optional(),
  address: z.string().trim().max(200).nullable().optional(),
  lat: z.number().nullable().optional(),
  lng: z.number().nullable().optional(),
  phone: z.string().trim().max(30).nullable().optional(),
  telegram: z.string().trim().max(60).nullable().optional(),
  instagram: z.string().trim().max(60).nullable().optional(),
  description: z.string().max(4000).default(""),
  priceFrom: z.number().min(0),
  priceUnit: z.enum(["FIXED", "PER_PERSON", "PER_HOUR"]),
  capacityMin: z.number().int().nullable().optional(),
  capacityMax: z.number().int().nullable().optional(),
  rating: z.number().min(0).max(5).default(0),
  coverImage: z.string().max(500).nullable().optional(),
  images: z.array(z.string().max(500)).max(20).default([]),
  tags: z.array(z.string().max(40)).max(12).default([]),
  isActive: z.boolean().default(true),
  isVerified: z.boolean().default(false),
  packages: z
    .array(z.object({ name: z.string().trim().min(1).max(120), description: z.string().max(400).nullable().optional(), price: z.number().min(0), unit: z.enum(["FIXED", "PER_PERSON", "PER_HOUR"]) }))
    .max(20)
    .default([]),
  busyDates: z.array(z.string()).max(400).default([]),
});
export type VendorInput = z.input<typeof vendorSchema>;

export async function saveVendor(id: string | null, input: VendorInput) {
  await requireAdmin();
  const parsed = vendorSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].path.join(".") + ": " + parsed.error.issues[0].message };
  const d = parsed.data;
  let slug = slugify(d.slug || d.name) || `xizmat-${Date.now()}`;
  const clash = await db.vendor.findFirst({ where: { slug, NOT: id ? { id } : undefined } });
  if (clash) slug = `${slug}-${Math.random().toString(36).slice(2, 6)}`;
  const data = {
    slug,
    name: d.name,
    category: d.category,
    region: d.region,
    district: d.district || null,
    address: d.address || null,
    lat: d.lat ?? null,
    lng: d.lng ?? null,
    phone: d.phone || null,
    telegram: d.telegram?.replace(/^@/, "") || null,
    instagram: d.instagram?.replace(/^@/, "") || null,
    description: d.description,
    priceFrom: BigInt(Math.round(d.priceFrom)),
    priceUnit: d.priceUnit,
    capacityMin: d.capacityMin ?? null,
    capacityMax: d.capacityMax ?? null,
    rating: d.rating,
    coverImage: d.coverImage || null,
    images: d.images,
    tags: d.tags,
    isActive: d.isActive,
    isVerified: d.isVerified,
  };
  const dates = [...new Set(d.busyDates)].map(fromDateInput).filter((x): x is Date => !!x);
  const vendor = await db.$transaction(async (tx) => {
    const v = id ? await tx.vendor.update({ where: { id }, data: { ...data, isDemo: false } }) : await tx.vendor.create({ data });
    await tx.vendorPackage.deleteMany({ where: { vendorId: v.id } });
    if (d.packages.length)
      await tx.vendorPackage.createMany({
        data: d.packages.map((p, i) => ({ vendorId: v.id, name: p.name, description: p.description || null, price: BigInt(Math.round(p.price)), unit: p.unit, order: i })),
      });
    await tx.vendorBusyDate.deleteMany({ where: { vendorId: v.id } });
    if (dates.length) await tx.vendorBusyDate.createMany({ data: dates.map((date) => ({ vendorId: v.id, date })) });
    return v;
  });
  revalidatePath("/xizmatlar");
  revalidatePath("/admin", "layout");
  return { id: vendor.id, slug: vendor.slug };
}

export async function deleteVendor(id: string) {
  await requireAdmin();
  await db.vendor.delete({ where: { id } });
  revalidatePath("/xizmatlar");
  revalidatePath("/admin", "layout");
}

export async function seedDemoVendors() {
  await requireAdmin();
  let created = 0;
  for (const v of DEMO_VENDORS) {
    const slug = slugify(v.name);
    if (await db.vendor.findUnique({ where: { slug } })) continue;
    const busy = Array.from({ length: 10 }, (_, i) => {
      const d = new Date();
      d.setUTCDate(d.getUTCDate() + 3 + ((i * 11 + v.name.length * 3) % 120));
      return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
    });
    await db.vendor.create({
      data: {
        slug,
        name: v.name,
        category: v.category,
        region: v.region,
        district: v.district,
        address: v.address,
        lat: v.lat ?? null,
        lng: v.lng ?? null,
        description: v.description,
        priceFrom: BigInt(v.priceFrom),
        priceUnit: v.priceUnit,
        capacityMin: v.capacityMin ?? null,
        capacityMax: v.capacityMax ?? null,
        rating: v.rating,
        reviews: v.reviews,
        tags: v.tags,
        isVerified: v.isVerified ?? false,
        isDemo: true,
        packages: { create: v.packages.map((p, i) => ({ name: p.name, description: p.description ?? null, price: BigInt(p.price), unit: p.unit, order: i })) },
        busyDates: { create: [...new Set(busy.map((b) => b.getTime()))].map((t) => ({ date: new Date(t) })) },
      },
    });
    created++;
  }
  revalidatePath("/xizmatlar");
  revalidatePath("/admin", "layout");
  return { created };
}

export async function removeDemoVendors() {
  await requireAdmin();
  const r = await db.vendor.deleteMany({ where: { isDemo: true } });
  revalidatePath("/xizmatlar");
  revalidatePath("/admin", "layout");
  return { deleted: r.count };
}

/** Moderation of vendors that signed up through the bot. */

export async function setVendorActive(id: string, isActive: boolean) {
  await requireAdmin();
  await db.vendor.update({ where: { id }, data: { isActive } });
  revalidatePath("/admin", "layout");
  revalidatePath("/xizmatlar");
}

/** Moderation of vendors that signed up through the bot (category = the catalog group it goes into). */
export async function setVendorStatus(id: string, status: "APPROVED" | "REJECTED", category?: string) {
  await requireAdmin();
  const { moderateVendor } = await import("@/lib/vendor-approve");
  await moderateVendor(id, status, category);
  revalidatePath("/admin", "layout");
  revalidatePath("/xizmatlar");
}
