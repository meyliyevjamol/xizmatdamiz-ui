import type { ReactNode } from "react";
import { AtSign as Instagram, BadgeCheck, MapPin, Phone, Send, Star, Users } from "lucide-react";
import type { VendorFull } from "@/lib/vendors";
import { formatNumber, googleMapUrl, yandexMapUrl } from "@/lib/utils";
import { PRICE_UNITS, vendorCategory } from "@/lib/wedding-data";
import { Badge } from "@/components/ui/card";
import { buttonClass } from "@/components/ui/button";
import { MapView } from "@/components/map/map-view";
import { VendorCover } from "./vendor-cover";
import { Availability } from "./availability";
import { AddToWedding, type WeddingOpt } from "./add-to-wedding";
import { LeadButton, type LeadPrefill } from "./lead-button";

export function VendorDetail({
  v,
  weddings,
  loggedIn,
  next,
  defaultWeddingId,
  highlightDate,
  lead,
}: {
  v: VendorFull;
  weddings: WeddingOpt[];
  loggedIn: boolean;
  next: string;
  defaultWeddingId?: string;
  highlightDate?: string | null;
  lead: LeadPrefill;
}) {
  const c = vendorCategory(v.category);
  const gallery = [v.coverImage, ...v.images].filter(Boolean) as string[];
  const side = gallery.slice(1, 3);

  return (
    <div className="grid grid-cols-1 gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,1fr)_380px]">
      <div className="flex min-w-0 flex-col gap-8">
        {/* gallery */}
        <div className={side.length ? "grid gap-2 overflow-hidden rounded-2xl sm:grid-cols-[2fr_1fr]" : "overflow-hidden rounded-2xl"}>
          <div className={gallery.length ? "relative aspect-[16/10] sm:row-span-2 sm:aspect-auto sm:min-h-[360px]" : "h-40 sm:h-52"}>
            <VendorCover category={v.category} image={gallery[0] ?? null} name={v.name} big className={gallery.length ? "absolute inset-0" : undefined} />
          </div>
          {side.map((g) => (
            <div key={g} className="hidden aspect-[4/3] sm:block">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={g} alt="" className="size-full object-cover" />
            </div>
          ))}
        </div>

        {/* title */}
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge>{c.single}</Badge>
            {v.isVerified && (
              <Badge tone="brand">
                <BadgeCheck className="size-3.5" /> Tasdiqlangan
              </Badge>
            )}
            {v.isDemo && <Badge tone="warn">Namuna ma’lumot</Badge>}
          </div>
          <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">{v.name}</h1>
          <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-[15px] text-muted">
            {v.rating > 0 && (
              <span className="inline-flex items-center gap-1.5">
                <Star className="size-4 fill-star text-star" />
                <span className="font-semibold text-ink tnum">{v.rating.toFixed(1)}</span> ({v.reviews} baho)
              </span>
            )}
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="size-4" /> {v.district ? `${v.district}, ` : ""}
              {v.region}
            </span>
            {v.capacityMax && (
              <span className="inline-flex items-center gap-1.5">
                <Users className="size-4" /> {v.capacityMin ? `${v.capacityMin}–` : "≤ "}
                {v.capacityMax} kishi
              </span>
            )}
          </div>
        </div>

        {v.isDemo && <p className="rounded-xl bg-warn-50 px-4 py-3 text-sm leading-relaxed text-ink-2">Bu namuna ma’lumot — platforma qanday ishlashini ko‘rsatish uchun. Haqiqiy xizmat ko‘rsatuvchilar admin tomonidan qo‘shiladi.</p>}

        {(v.description || v.tags.length > 0) && (
          <Block title="Ma’lumot">
            {v.description && <p className="whitespace-pre-line text-[15px] leading-relaxed text-ink-2">{v.description}</p>}
            {v.tags.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-1.5">
                {v.tags.map((t) => (
                  <span key={t} className="rounded-full border border-line px-3 py-1 text-[13px] text-ink-2">
                    {t}
                  </span>
                ))}
              </div>
            )}
          </Block>
        )}

        {v.packages.length > 0 && (
          <Block title="Paketlar va narxlar">
            <ul className="divide-y divide-line-2">
              {v.packages.map((p) => (
                <li key={p.id} className="flex items-start justify-between gap-4 py-3.5 first:pt-0 last:pb-0">
                  <div className="min-w-0">
                    <div className="text-[15px] font-semibold">{p.name}</div>
                    {p.description && <div className="mt-0.5 text-sm leading-snug text-muted">{p.description}</div>}
                  </div>
                  <div className="shrink-0 text-right">
                    <div className="text-[15px] font-semibold tnum">{formatNumber(p.price)} so‘m</div>
                    {PRICE_UNITS[p.unit] && <div className="text-[13px] text-muted">{PRICE_UNITS[p.unit]}</div>}
                  </div>
                </li>
              ))}
            </ul>
          </Block>
        )}

        <Block title="Bo‘sh kunlar">
          <Availability busy={v.busyDates} highlight={highlightDate} />
        </Block>

        {v.lat !== null && v.lng !== null && (
          <Block title="Manzil">
            {v.address && <p className="-mt-2 mb-4 text-[15px] text-muted">{v.address}</p>}
            <div className="h-64 overflow-hidden rounded-2xl border border-line">
              <MapView lat={v.lat} lng={v.lng} />
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <a href={yandexMapUrl(v.lat, v.lng)} target="_blank" rel="noreferrer" className={buttonClass("secondary", "sm")}>
                Yandex xaritada ochish
              </a>
              <a href={googleMapUrl(v.lat, v.lng)} target="_blank" rel="noreferrer" className={buttonClass("secondary", "sm")}>
                Google Maps’da ochish
              </a>
            </div>
          </Block>
        )}
      </div>

      {/* sticky side */}
      <div>
        <div className="flex flex-col gap-6 rounded-2xl border border-line bg-surface p-5 sm:p-6 lg:sticky lg:top-24">
          <div>
            <div className="text-[13px] font-medium text-muted">Narxi</div>
            <div className="mt-0.5 text-3xl font-bold tracking-tight tnum">
              {formatNumber(v.priceFrom)} <span className="text-base font-medium text-muted">so‘mdan</span>
            </div>
            {PRICE_UNITS[v.priceUnit] && <div className="text-sm text-muted">{PRICE_UNITS[v.priceUnit]}</div>}
          </div>

          <LeadButton vendorId={v.id} vendorName={v.name} prefill={lead} />

          <div className="border-t border-line-2 pt-5">
            <div className="mb-3 text-[13px] font-medium text-muted">To‘y byudjetiga qo‘shish</div>
            <AddToWedding vendorId={v.id} packages={v.packages} weddings={weddings} busy={v.busyDates} loggedIn={loggedIn} next={next} defaultWeddingId={defaultWeddingId} />
          </div>

          <div className="border-t border-line-2 pt-5">
            <div className="mb-2 text-[13px] font-medium text-muted">Bog‘lanish</div>
            {v.phone || v.telegram || v.instagram ? (
              <div className="flex flex-col">
                {v.phone && <Contact href={`tel:${v.phone.replace(/\s/g, "")}`} icon={Phone} label={v.phone} />}
                {v.telegram && <Contact href={`https://t.me/${v.telegram}`} icon={Send} label={`@${v.telegram}`} />}
                {v.instagram && <Contact href={`https://instagram.com/${v.instagram}`} icon={Instagram} label={`@${v.instagram}`} />}
              </div>
            ) : (
              <p className="text-sm text-muted">{v.isDemo ? "Namuna xizmat — aloqa ma’lumoti yo‘q." : "Aloqa ma’lumoti kiritilmagan."}</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-t border-line pt-6">
      <h2 className="mb-4 text-lg font-semibold tracking-tight">{title}</h2>
      {children}
    </section>
  );
}

function Contact({ href, icon: Icon, label }: { href: string; icon: typeof Phone; label: string }) {
  return (
    <a href={href} target="_blank" rel="noopener" className="flex h-11 items-center gap-3 text-[15px] font-medium transition-colors hover:text-brand">
      <Icon className="size-[18px] text-muted" /> {label}
    </a>
  );
}
