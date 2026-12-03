import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, ExternalLink } from "lucide-react";
import { db } from "@/lib/db";
import { VendorForm, type VendorFormValue } from "@/components/admin/vendor-form";

export default async function AdminVendorPage({ params }: PageProps<"/admin/xizmatlar/[id]">) {
  const { id } = await params;
  const isNew = id === "yangi";
  const v = isNew ? null : await db.vendor.findUnique({ where: { id }, include: { packages: { orderBy: { order: "asc" } }, busyDates: true } });
  if (!isNew && !v) notFound();

  const initial: VendorFormValue = v
    ? {
        name: v.name,
        slug: v.slug,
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
        priceUnit: v.priceUnit as "FIXED" | "PER_PERSON" | "PER_HOUR",
        capacityMin: v.capacityMin,
        capacityMax: v.capacityMax,
        rating: v.rating,
        coverImage: v.coverImage,
        images: v.images,
        tags: v.tags,
        isActive: v.isActive,
        isVerified: v.isVerified,
        packages: v.packages.map((p) => ({ name: p.name, description: p.description ?? "", price: Number(p.price), unit: p.unit as "FIXED" | "PER_PERSON" | "PER_HOUR" })),
        busyDates: v.busyDates.map((b) => b.date.toISOString().slice(0, 10)),
      }
    : {
        name: "",
        category: "toyxona",
        region: "Toshkent shahri",
        description: "",
        priceFrom: 0,
        priceUnit: "FIXED",
        rating: 0,
        images: [],
        tags: [],
        isActive: true,
        isVerified: false,
        packages: [],
        busyDates: [],
      };

  return (
    <>
      <div className="mb-6 flex items-end justify-between gap-4">
        <div>
          <Link href="/admin/xizmatlar?tab=hammasi" className="inline-flex items-center gap-1 text-[13px] font-semibold text-muted hover:text-ink">
            <ChevronLeft className="size-4" /> Xizmatlar
          </Link>
          <h1 className="mt-2 font-display text-[36px] font-semibold leading-none tracking-tight">{isNew ? "Yangi xizmat" : v!.name}</h1>
        </div>
        {v && (
          <Link href={`/xizmatlar/${v.slug}`} target="_blank" className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-brand hover:underline">
            Saytda ko‘rish <ExternalLink className="size-3.5" />
          </Link>
        )}
      </div>
      <VendorForm id={isNew ? null : id} initial={initial} />
    </>
  );
}
