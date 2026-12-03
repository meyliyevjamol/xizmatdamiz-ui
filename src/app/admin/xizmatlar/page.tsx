import Link from "next/link";
import { ChevronLeft, ExternalLink, Phone, Plus, Send } from "lucide-react";
import { db } from "@/lib/db";
import { BOT_USERNAME } from "@/lib/telegram";
import { placeLabel } from "@/lib/districts";
import { cn, formatNumber } from "@/lib/utils";
import { vendorCategory } from "@/lib/wedding-data";
import { ButtonLink, buttonClass } from "@/components/ui/button";
import { Empty, PageTitle } from "@/components/ui/card";
import { VendorCover } from "@/components/services/vendor-cover";
import { Stat, Stats } from "@/components/admin/ui";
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

  // “Yangi” is its own screen (the add form); the other two are tabs of the list.
  if (tab === "yangi")
    return (
      <>
        <PageTitle
          eyebrow={
            <Link href="/admin/xizmatlar?tab=hammasi" className="-my-2 inline-flex items-center gap-1 py-2 transition-colors hover:text-ink">
              <ChevronLeft className="size-4" /> Xizmatlar
            </Link>
          }
          title="Yangi xizmat"
        />
        <QuickVendorForm />
      </>
    );

  const tabs: { id: Tab; label: string; badge?: number }[] = [
    { id: "kutmoqda", label: "Tasdiq kutmoqda", badge: pending.length },
    { id: "hammasi", label: "Barcha xizmatlar" },
  ];

  return (
    <>
      <PageTitle
        title="Xizmatlar"
        action={
          <ButtonLink href="/admin/xizmatlar?tab=yangi" variant={tab === "hammasi" ? "primary" : "secondary"}>
            <Plus /> Yangi qo‘shish
          </ButtonLink>
        }
      />

      <div className="flex flex-col gap-6">
        <Stats className="grid-cols-3 sm:grid-cols-3">
          <Stat href="/admin/xizmatlar?tab=kutmoqda" label="Tasdiq kutmoqda" value={pending.length} tone={pending.length ? "text-warn" : undefined} />
          <Stat href="/admin/xizmatlar?tab=hammasi" label="Katalogda" value={live.length} />
          <Stat label="Jami" value={vendors.length} />
        </Stats>

        <nav aria-label="Xizmatlar ro‘yxati" className="no-scrollbar -mx-4 flex gap-6 overflow-x-auto border-b border-line px-4 sm:mx-0 sm:px-0">
          {tabs.map((t) => {
            const on = tab === t.id;
            return (
              <Link
                key={t.id}
                href={`/admin/xizmatlar?tab=${t.id}`}
                aria-current={on ? "page" : undefined}
                className={cn("relative flex h-11 shrink-0 items-center gap-2 text-sm transition-colors", on ? "font-semibold text-ink" : "font-medium text-muted hover:text-ink")}
              >
                {t.label}
                {!!t.badge && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-brand px-1.5 text-xs font-semibold text-white tnum">{t.badge}</span>}
                {on && <span className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-brand" />}
              </Link>
            );
          })}
        </nav>

        {tab === "kutmoqda" &&
          (pending.length ? (
            <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
              {pending.map((v) => (
                <article key={v.id} className="flex flex-col overflow-hidden rounded-2xl border border-line bg-surface">
                  <div className="no-scrollbar flex gap-1 overflow-x-auto border-b border-line bg-line-2 p-1">
                    {(v.images.length ? v.images : [null]).map((src, i) => (
                      <div key={i} className="aspect-4/3 w-2/3 shrink-0 overflow-hidden rounded-xl sm:w-1/2">
                        <VendorCover category={v.category} image={src} name={v.name} />
                      </div>
                    ))}
                  </div>
                  <div className="flex flex-1 flex-col gap-3 p-4 sm:p-5">
                    <div>
                      <div className="text-[13px] font-medium text-muted">{vendorCategory(v.category).single}</div>
                      <h2 className="mt-0.5 text-lg font-semibold leading-snug tracking-tight">{v.name}</h2>
                      <div className="mt-1 text-sm text-muted">
                        {placeLabel(v.region, v.district)} · <span className="tnum">{v.priceFrom ? `${formatNumber(Number(v.priceFrom))} so‘mdan` : "narxi kelishiladi"}</span>
                      </div>
                    </div>
                    {(v.phone || v.instagram || v.telegram) && (
                      <div className="flex flex-wrap gap-2">
                        {v.phone && (
                          <a href={`tel:${v.phone}`} className={buttonClass("soft", "sm", "tnum")}><Phone /> {v.phone}</a>
                        )}
                        {v.instagram && (
                          <a href={`https://instagram.com/${v.instagram}`} target="_blank" className={buttonClass("soft", "sm")}><ExternalLink /> @{v.instagram}</a>
                        )}
                        {v.telegram && (
                          <a href={`https://t.me/${v.telegram}`} target="_blank" className={buttonClass("soft", "sm")}><Send /> @{v.telegram}</a>
                        )}
                      </div>
                    )}
                    <div className="mt-auto flex flex-col gap-1 pt-1">
                      <ModerateButtons id={v.id} category={v.category} />
                      <ButtonLink href={`/admin/xizmatlar/${v.id}`} variant="ghost" size="sm">Batafsil tahrirlash</ButtonLink>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <Empty title="Tasdiq kutayotgan xizmat yo‘q">
              Xizmat ko‘rsatuvchilarga shu havolani yuboring — ular botda 1 daqiqada qo‘shiladi va shu yerda paydo bo‘ladi:
              <a href={`https://t.me/${BOT_USERNAME}?start=vendor`} target="_blank" className="mt-2 block break-all font-semibold text-brand hover:underline">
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
      </div>
    </>
  );
}
