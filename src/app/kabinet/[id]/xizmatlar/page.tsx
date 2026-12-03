import { Suspense } from "react";
import Link from "next/link";
import { CalendarCheck2 } from "lucide-react";
import { VendorJoinCard } from "@/components/services/vendor-join";
import { db } from "@/lib/db";
import { expenseWhere, requireMember } from "@/lib/access";
import { categoryCounts, listVendors, parseFilters, serializeVendor } from "@/lib/vendors";
import { formatDate, formatNumber } from "@/lib/utils";
import { vendorCategory } from "@/lib/wedding-data";
import { Card } from "@/components/ui/card";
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
      <div className="mb-5">
        <h2 className="font-display text-[30px] font-semibold leading-tight tracking-tight">Xizmatlar</h2>
        <p className="mt-1 max-w-3xl text-[14px] text-muted">
          To‘yxona, oshpaz, karnay-surnay, dekor va boshqalarni tanlang — narxi to‘g‘ridan-to‘g‘ri xarajatlar kalkulyatoriga tushadi.
        </p>
      </div>

      {chosen.length > 0 && (
        <section className="mb-8">
          <h3 className="mb-3 text-[12px] font-bold uppercase tracking-wider text-faint">Tanlangan xizmatlar ({chosen.length})</h3>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {chosen.map((x) => {
              const v = serializeVendor(x.vendor!);
              return (
                <Link key={x.id} href={`/xizmatlar/${v.slug}?toy=${id}`} className="group">
                  <Card className="flex items-center gap-3 p-3 transition group-hover:shadow-lift">
                    <div className="size-14 shrink-0 overflow-hidden rounded-xl">
                      <VendorCover category={v.category} image={v.coverImage} name={v.name} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[14px] font-bold">{x.title}</div>
                      <div className="text-[12px] text-muted">{vendorCategory(v.category).single} · {formatNumber(Number(x.planned))} so‘m{x.unit === "PER_PERSON" ? " × kishi" : ""}</div>
                    </div>
                  </Card>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {useWeddingDate && (
        <div className="mb-4 flex items-center gap-2.5 rounded-xl bg-ok-50 px-4 py-3 text-[13px] text-ink-2 ring-1 ring-ok/15">
          <CalendarCheck2 className="size-4 text-ok" />
          To‘y sanangiz — <b>{formatDate(wedding.weddingDate)}</b> — kuni bo‘sh xizmatlar ko‘rsatilmoqda.
          <Link href={`/kabinet/${id}/xizmatlar?sana=`} className="ml-auto font-semibold text-brand hover:underline">Hammasini ko‘rish</Link>
        </div>
      )}

      <Suspense>
        <FilterBar total={vendors.length} counts={await categoryCounts(filters)} />
      </Suspense>
      <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {vendors.map((v) => (
          <VendorCard key={v.id} v={v} href={`/xizmatlar/${v.slug}?toy=${id}`} />
        ))}
      </div>
      <div className="mt-6">
        <VendorJoinCard empty={!vendors.length} />
      </div>
    </>
  );
}
