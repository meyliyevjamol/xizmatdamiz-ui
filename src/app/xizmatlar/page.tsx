import { Suspense } from "react";
import { categoryCounts, listVendors, parseFilters } from "@/lib/vendors";
import { SiteHeader } from "@/components/site-header";
import { FilterBar } from "@/components/services/filter-bar";
import { VendorCard } from "@/components/services/vendor-card";
import { VendorJoinCard } from "@/components/services/vendor-join";

export const metadata = {
  title: "To‘y xizmatlari — to‘yxonalar, karnay-surnay, dekor, foto",
  description: "O‘zbekiston bo‘ylab to‘yxonalar, oshpazlar, karnay-surnaychilar, dekor, foto-video va boshqa to‘y xizmatlari. Bo‘sh sanani tekshiring va byudjetga qo‘shing.",
};

export default async function ServicesPage({ searchParams }: PageProps<"/xizmatlar">) {
  const sp = await searchParams;
  const f = parseFilters(sp);
  const [vendors, counts] = await Promise.all([listVendors(f), categoryCounts(f)]);

  return (
    <>
      <SiteHeader />
      <main className="pb-20">
        <section className="relative overflow-hidden border-b border-line">
          <div className="bg-grain pointer-events-none absolute inset-0 [mask-image:linear-gradient(to_bottom,black,transparent)]" />
          <div className="pointer-events-none absolute -right-32 -top-32 size-[420px] rounded-full bg-gold-100/70 blur-[100px]" />
          <div className="container-page relative py-10 sm:py-14">
            <div className="text-xs font-bold uppercase tracking-[0.14em] text-gold">Xizmatlar katalogi</div>
            <h1 className="mt-2 font-display text-[42px] font-semibold leading-[1] tracking-tight sm:text-[56px]">
              To‘yingiz uchun <span className="italic text-gold">eng yaxshilari</span>
            </h1>
            <p className="mt-3 max-w-xl text-[15px] text-muted">
              Sana va mehmonlar sonini kiriting — faqat o‘sha kuni bo‘sh va sig‘adigan xizmatlar chiqadi. Yoqqanini bir bosishda to‘y byudjetingizga qo‘shing.
            </p>
          </div>
        </section>
        <div className="container-page mt-6">
          <Suspense>
            <FilterBar total={vendors.length} counts={counts} />
          </Suspense>
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {vendors.map((v) => (
              <VendorCard key={v.id} v={v} />
            ))}
          </div>
          <div className="mt-6">
            <VendorJoinCard empty={!vendors.length} />
          </div>
        </div>
      </main>
    </>
  );
}
