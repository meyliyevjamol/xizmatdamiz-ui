import Link from "next/link";
import { Clock, ExternalLink, Phone, Plus, Send, Store } from "lucide-react";
import { db } from "@/lib/db";
import { BOT_USERNAME } from "@/lib/telegram";
import { placeLabel } from "@/lib/districts";
import { cn, formatNumber } from "@/lib/utils";
import { vendorCategory } from "@/lib/wedding-data";
import { VendorCover } from "@/components/services/vendor-cover";
import { ModerateButtons } from "@/components/admin/moderate-buttons";
import { DemoButtons } from "@/components/admin/demo-buttons";
import { VendorList } from "@/components/admin/vendor-list";
import { QuickVendorForm } from "@/components/admin/quick-vendor-form";

type Tab = "kutmoqda" | "hammasi" | "yangi";

export default async function AdminHome({ searchParams }: PageProps<"/admin/xizmatlar">) {
  const sp = await searchParams;
  const vendors = await db.vendor.findMany({ orderBy: [{ createdAt: "desc" }], include: { _count: { select: { leads: true } } } });
  const pending = vendors.filter((v) => v.status === "PENDING");
  const live = vendors.filter((v) => v.status === "APPROVED" && v.isActive);
  const tab: Tab = (["kutmoqda", "hammasi", "yangi"] as const).find((t) => t === sp.tab) ?? (pending.length ? "kutmoqda" : "hammasi");

  const tabs: { id: Tab; label: string; badge?: number }[] = [
    { id: "kutmoqda", label: "Tasdiq kutmoqda", badge: pending.length },
    { id: "hammasi", label: "Barcha xizmatlar" },
    { id: "yangi", label: "+ Yangi qo‘shish" },
  ];

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-3 gap-2.5">
        <Tile href="/admin/xizmatlar?tab=kutmoqda" label="Tasdiq kutmoqda" value={pending.length} tone={pending.length ? "bg-gold-50 ring-gold-100 text-gold-600" : "bg-surface ring-line"} icon={Clock} />
        <Tile href="/admin/xizmatlar?tab=hammasi" label="Katalogda" value={live.length} tone="bg-surface ring-line" icon={Store} />
        <Tile href="/admin/xizmatlar?tab=yangi" label="Yangi qo‘shish" value="+" tone="bg-brand text-white ring-brand" icon={Plus} />
      </div>

      <nav className="-mx-4 flex gap-1 overflow-x-auto border-b border-line px-4 [scrollbar-width:none] sm:mx-0 sm:px-0">
        {tabs.map((t) => (
          <Link key={t.id} href={`/admin/xizmatlar?tab=${t.id}`} className={cn("relative flex shrink-0 items-center gap-1.5 px-3 pb-3 pt-1 text-[14px] font-bold", tab === t.id ? "text-brand" : "text-muted")}>
            {t.label}
            {!!t.badge && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-gold px-1 text-[11px] text-white">{t.badge}</span>}
            <span className={cn("absolute inset-x-2 bottom-0 h-[2.5px] rounded-full", tab === t.id ? "bg-brand" : "bg-transparent")} />
          </Link>
        ))}
      </nav>

      {tab === "kutmoqda" &&
        (pending.length ? (
          <div className="grid gap-4 md:grid-cols-2">
            {pending.map((v) => (
              <article key={v.id} className="overflow-hidden rounded-3xl border border-gold-100 bg-surface shadow-soft">
                <div className="flex gap-1 overflow-x-auto bg-paper p-1 [scrollbar-width:none]">
                  {(v.images.length ? v.images : [null]).map((src, i) => (
                    <div key={i} className="aspect-[4/3] w-[70%] shrink-0 overflow-hidden rounded-2xl sm:w-[48%]">
                      <VendorCover category={v.category} image={src} name={v.name} />
                    </div>
                  ))}
                </div>
                <div className="flex flex-col gap-2 p-4">
                  <div className="text-[12px] font-bold uppercase tracking-wider text-gold-600">{vendorCategory(v.category).single}</div>
                  <div className="text-[19px] font-bold leading-tight">{v.name}</div>
                  <div className="text-[13.5px] text-muted">
                    {placeLabel(v.region, v.district)} · {v.priceFrom ? `${formatNumber(Number(v.priceFrom))} so‘mdan` : "narxi kelishiladi"}
                  </div>
                  <div className="flex flex-wrap gap-2 text-[13.5px] font-semibold">
                    {v.phone && (
                      <a href={`tel:${v.phone}`} className="inline-flex items-center gap-1.5 rounded-full bg-line-2 px-3 py-1.5"><Phone className="size-3.5" /> {v.phone}</a>
                    )}
                    {v.instagram && (
                      <a href={`https://instagram.com/${v.instagram}`} target="_blank" className="inline-flex items-center gap-1.5 rounded-full bg-line-2 px-3 py-1.5"><ExternalLink className="size-3.5" /> @{v.instagram}</a>
                    )}
                    {v.telegram && (
                      <a href={`https://t.me/${v.telegram}`} target="_blank" className="inline-flex items-center gap-1.5 rounded-full bg-line-2 px-3 py-1.5"><Send className="size-3.5" /> @{v.telegram}</a>
                    )}
                  </div>
                  <div className="mt-2 flex flex-col gap-2">
                    <ModerateButtons id={v.id} category={v.category} />
                    <Link href={`/admin/xizmatlar/${v.id}`} className="text-center text-[13.5px] font-bold text-brand">Batafsil tahrirlash</Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <Empty>
            Tasdiq kutayotgan xizmat yo‘q. Xizmat ko‘rsatuvchilarga shu havolani yuboring — ular botda 1 daqiqada qo‘shiladi va shu yerda paydo bo‘ladi:
            <a href={`https://t.me/${BOT_USERNAME}?start=vendor`} target="_blank" className="mt-2 block break-all font-bold text-brand">
              t.me/{BOT_USERNAME}?start=vendor
            </a>
          </Empty>
        ))}

      {tab === "hammasi" && (
        <>
          <VendorList
            rows={vendors.map((v) => ({
              id: v.id,
              slug: v.slug,
              name: v.name,
              category: v.category,
              region: v.region,
              district: v.district,
              priceFrom: Number(v.priceFrom),
              coverImage: v.coverImage,
              status: v.status,
              isActive: v.isActive,
              isDemo: v.isDemo,
              leads: v._count.leads,
            }))}
          />
          <DemoButtons demoCount={vendors.filter((v) => v.isDemo).length} />
        </>
      )}

      {tab === "yangi" && <QuickVendorForm />}
    </div>
  );
}


function Tile({ href, label, value, tone, icon: Icon }: { href: string; label: string; value: number | string; tone: string; icon: typeof Clock }) {
  return (
    <Link href={href} className={cn("flex flex-col gap-1 rounded-2xl p-3.5 ring-1 transition active:scale-[0.98]", tone)}>
      <Icon className="size-5" />
      <span className="text-[24px] font-extrabold leading-none tnum">{value}</span>
      <span className="text-[12px] font-semibold leading-tight opacity-80">{label}</span>
    </Link>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <div className="rounded-3xl border border-dashed border-line bg-surface px-6 py-10 text-center text-[14.5px] text-ink-2">{children}</div>;
}
