import { Suspense } from "react";
import Link from "next/link";
import { VendorJoinCard } from "@/components/services/vendor-join";
import { db } from "@/lib/db";
import { expenseWhere, requireMember } from "@/lib/access";
import { categoryCounts, listVendors, parseFilters, serializeVendor } from "@/lib/vendors";
import { formatDate, formatNumber } from "@/lib/utils";
import { vendorCategory } from "@/lib/wedding-data";
import { FilterBar } from "@/components/services/filter-bar";
import { VendorCard } from "@/components/services/vendor-card";
import { VendorCover } from "@/components/services/vendor-cover";

export const metadata = { title: "Xizmatlar" };

export default async function WeddingServicesPage({ params, searchParams }: PageProps<"/kabinet/[id]/xizmatlar">) {
  const { id } = await params;
  const sp = await searchParams;
  const { member, wedding } = await requireMember(id);
  const date = wedding.weddingDate ? wedding.weddingDate.toISOString().slice(0, 10) : undefined;
  const filters = parseFilters(sp);
  const useWeddingDate = !("sana" in sp) && !!date;
  if (useWeddingDate) filters.date = date;
  if (!("hudud" in sp) && wedding.region) filters.region = wedding.region;

  const [vendors, chosen] = await Promise.all([
    listVendors(filters),
    db.expenseItem.findMany({
      where: { ...expenseWhere(member, wedding), vendorId: { not: null } },
      include: { vendor: true },
      orderBy: { order: "desc" },
    }),
  ]);

  return (
    <>
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Xizmatlar</h1>
        <p className="mt-1.5 max-w-2xl text-[15px] leading-relaxed text-muted">
          To‘yxona, oshpaz, karnay-surnay, dekor va boshqalarni tanlang — narxi to‘g‘ridan-to‘g‘ri xarajatlar kalkulyatoriga tushadi.
        </p>
      </div>

      {chosen.length > 0 && (
        <section className="mb-8">
          <h3 className="mb-3 text-[13px] font-medium text-muted">Tanlangan xizmatlar · {chosen.length}</h3>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {chosen.map((x) => {
              const v = serializeVendor(x.vendor!);
              return (
                <Link key={x.id} href={`/xizmatlar/${v.slug}?toy=${id}`} className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-3 transition-colors hover:border-faint">
                    <div className="size-14 shrink-0 overflow-hidden rounded-xl">
                      <VendorCover category={v.category} image={v.coverImage} name={v.name} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[15px] font-semibold">{x.title}</div>
                      <div className="truncate text-[13px] text-muted tnum">{vendorCategory(v.category).single} · {formatNumber(Number(x.planned))} so‘m{x.unit === "PER_PERSON" ? " × kishi" : ""}</div>
                    </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {useWeddingDate && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-xl bg-brand-50 px-4 py-3 text-sm text-ink-2">
          <span>
            To‘y sanangiz — <span className="font-semibold text-ink">{formatDate(wedding.weddingDate)}</span> — kuni bo‘sh xizmatlar ko‘rsatilmoqda.
          </span>
          <Link href={`/kabinet/${id}/xizmatlar?sana=`} className="font-semibold text-brand hover:underline">
            Hammasini ko‘rish
          </Link>
        </div>
      )}

      <Suspense>
        <FilterBar total={vendors.length} counts={await categoryCounts(filters)} />
      </Suspense>
      <div className="mt-6 grid grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {vendors.map((v) => (
          <VendorCard key={v.id} v={v} href={`/xizmatlar/${v.slug}?toy=${id}`} />
        ))}
      </div>
      <div className="mt-10">
        <VendorJoinCard empty={!vendors.length} />
      </div>
    </>
  );
}
