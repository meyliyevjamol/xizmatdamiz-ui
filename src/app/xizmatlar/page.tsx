import { Suspense } from "react";
import { categoryCounts, listVendors, parseFilters } from "@/lib/vendors";
import { BOT_USERNAME } from "@/lib/telegram";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { FilterBar } from "@/components/services/filter-bar";
import { VendorCard } from "@/components/services/vendor-card";
import { VendorJoinCard } from "@/components/services/vendor-join";
import { Reveal } from "@/components/ui/motion";

export const metadata = {
  title: "To‘y xizmatlari — to‘yxonalar, karnay-surnay, dekor, foto",
  description: "O‘zbekiston bo‘ylab to‘yxonalar, oshpazlar, karnay-surnaychilar, dekor, foto-video va boshqa to‘y xizmatlari. Bo‘sh sanani tekshiring va byudjetga qo‘shing.",
};

export default async function ServicesPage({ searchParams }: PageProps<"/xizmatlar">) {
  const sp = await searchParams;
  const f = parseFilters(sp);
  const [vendors, counts] = await Promise.all([listVendors(f), categoryCounts(f)]);

  return (
    <div className="flex min-h-dvh flex-col bg-surface">
      <SiteHeader />
      <main className="container-page flex-1 pb-16 pt-8 lg:pb-24 lg:pt-14">
        <h1 className="animate-rise text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl">To‘y xizmatlari</h1>
        <p className="mt-3 max-w-xl animate-rise text-base leading-relaxed text-muted [animation-delay:90ms] sm:text-lg">Sana va mehmonlar sonini kiriting — o‘sha kuni bo‘sh va sig‘adigan xizmatlar chiqadi. Yoqqanini to‘y byudjetingizga qo‘shing.</p>

        <div className="mt-8 lg:mt-10">
          <Suspense>
            <FilterBar total={vendors.length} counts={counts} />
          </Suspense>
        </div>
        {vendors.length > 0 && (
          <div className="mt-6 grid grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {vendors.map((v, i) => (
              <Reveal key={v.id} delay={(i % 4) * 70}>
                <VendorCard v={v} />
              </Reveal>
            ))}
          </div>
        )}
        <div className="mt-10">
          <VendorJoinCard empty={!vendors.length} />
        </div>
      </main>
      <SiteFooter botUsername={BOT_USERNAME} />
    </div>
  );
}
