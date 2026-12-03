import { AtSign as Instagram, BadgeCheck, Info, MapPin, Navigation, Phone, Send, Star, Tag, Users } from "lucide-react";
import type { VendorFull } from "@/lib/vendors";
import { formatNumber, googleMapUrl, yandexMapUrl } from "@/lib/utils";
import { PRICE_UNITS, vendorCategory } from "@/lib/wedding-data";
import { Card } from "@/components/ui/card";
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

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
      <div className="flex min-w-0 flex-col gap-6">
        {/* Gallery */}
        <div className="grid gap-2 overflow-hidden rounded-3xl sm:grid-cols-[2fr_1fr]">
          <div className="aspect-[16/10] sm:row-span-2 sm:aspect-auto sm:min-h-[360px]">
            <VendorCover category={v.category} image={gallery[0] ?? null} name={v.name} big />
          </div>
          {gallery.slice(1, 3).map((g) => (
            <div key={g} className="hidden aspect-[4/3] sm:block">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={g} alt="" className="size-full object-cover" />
            </div>
          ))}
        </div>

        {/* Title */}
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-brand-50 px-3 py-1 text-[12px] font-bold text-brand ring-1 ring-brand-100">{c.single}</span>
            {v.isVerified && (
              <span className="inline-flex items-center gap-1 rounded-full bg-ok-50 px-2.5 py-1 text-[12px] font-bold text-ok ring-1 ring-ok/15">
                <BadgeCheck className="size-3.5" /> Tasdiqlangan
              </span>
            )}
            {v.isDemo && <span className="rounded-full bg-ink px-2.5 py-1 text-[11.5px] font-bold text-white">Namuna ma’lumot</span>}
          </div>
          <h1 className="mt-3 font-display text-[40px] font-semibold leading-[1.02] tracking-tight sm:text-[48px]">{v.name}</h1>
          <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-[14px] text-muted">
            {v.rating > 0 && (
              <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
                <Star className="size-4 fill-gold text-gold" /> {v.rating.toFixed(1)} <span className="font-normal text-muted">({v.reviews} baho)</span>
              </span>
            )}
            <span className="inline-flex items-center gap-1.5"><MapPin className="size-4" /> {v.district ? `${v.district}, ` : ""}{v.region}</span>
            {v.capacityMax && <span className="inline-flex items-center gap-1.5"><Users className="size-4" /> {v.capacityMin ? `${v.capacityMin}–` : "≤ "}{v.capacityMax} kishi</span>}
          </div>
        </div>

        {v.isDemo && (
          <div className="flex gap-3 rounded-2xl bg-gold-50 p-4 text-[13px] leading-relaxed text-ink-2 ring-1 ring-gold-100">
            <Info className="mt-0.5 size-4 shrink-0 text-gold" />
            Bu namuna ma’lumot — platforma qanday ishlashini ko‘rsatish uchun. Haqiqiy xizmat ko‘rsatuvchilar admin tomonidan qo‘shiladi.
          </div>
        )}

        {(v.description || v.tags.length > 0) && (
        <Card className="p-5 sm:p-6">
          <h2 className="text-[16px] font-bold">Ma’lumot</h2>
          {v.description && <p className="mt-2 whitespace-pre-line text-[14.5px] leading-relaxed text-ink-2">{v.description}</p>}
          {v.tags.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-1.5">
              {v.tags.map((t) => (
                <span key={t} className="inline-flex items-center gap-1 rounded-full bg-paper px-2.5 py-1 text-[12px] font-semibold text-ink-2 ring-1 ring-line">
                  <Tag className="size-3 text-gold" /> {t}
                </span>
              ))}
            </div>
          )}
        </Card>
        )}

        {v.packages.length > 0 && (
          <Card className="p-5 sm:p-6">
            <h2 className="text-[16px] font-bold">Paketlar va narxlar</h2>
            <ul className="mt-3 divide-y divide-line-2">
              {v.packages.map((p) => (
                <li key={p.id} className="flex items-start justify-between gap-4 py-3">
                  <div>
                    <div className="text-[14.5px] font-semibold">{p.name}</div>
                    {p.description && <div className="mt-0.5 text-[13px] text-muted">{p.description}</div>}
                  </div>
                  <div className="shrink-0 text-right">
                    <div className="text-[15px] font-extrabold tnum">{formatNumber(p.price)} so‘m</div>
                    {PRICE_UNITS[p.unit] && <div className="text-[11.5px] font-semibold text-gold-600">{PRICE_UNITS[p.unit]}</div>}
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        )}

        <Card className="p-5 sm:p-6">
          <h2 className="mb-4 text-[16px] font-bold">Bo‘sh kunlar</h2>
          <Availability busy={v.busyDates} highlight={highlightDate} />
        </Card>

        {v.lat !== null && v.lng !== null && (
          <Card className="overflow-hidden">
            <div className="p-5 pb-3 sm:px-6">
              <h2 className="text-[16px] font-bold">Manzil</h2>
              {v.address && <p className="mt-1 text-[13.5px] text-muted">{v.address}</p>}
            </div>
            <div className="h-64">
              <MapView lat={v.lat} lng={v.lng} />
            </div>
            <div className="grid grid-cols-2 gap-px bg-line">
              <a href={yandexMapUrl(v.lat, v.lng)} target="_blank" className="flex h-12 items-center justify-center gap-2 bg-surface text-[13.5px] font-bold hover:bg-paper"><Navigation className="size-4 text-gold" /> Yandex xarita</a>
              <a href={googleMapUrl(v.lat, v.lng)} target="_blank" className="flex h-12 items-center justify-center gap-2 bg-surface text-[13.5px] font-bold hover:bg-paper"><Navigation className="size-4 text-gold" /> Google Maps</a>
            </div>
          </Card>
        )}
      </div>

      {/* Sticky side */}
      <div>
        <div className="flex flex-col gap-4 lg:sticky lg:top-24">
          <Card className="p-5 sm:p-6">
            <div className="text-[12px] font-semibold uppercase tracking-wider text-faint">narxi</div>
            <div className="mt-1 text-[28px] font-extrabold tracking-tight tnum">
              {formatNumber(v.priceFrom)} <span className="text-[14px] font-semibold text-muted">so‘mdan</span>
            </div>
            {PRICE_UNITS[v.priceUnit] && <div className="text-[13px] font-semibold text-gold-600">{PRICE_UNITS[v.priceUnit]}</div>}
            <div className="mt-5">
              <LeadButton vendorId={v.id} vendorName={v.name} prefill={lead} />
              <div className="mt-2" />
              <AddToWedding vendorId={v.id} packages={v.packages} weddings={weddings} busy={v.busyDates} loggedIn={loggedIn} next={next} defaultWeddingId={defaultWeddingId} />
            </div>
          </Card>
          <Card className="p-5">
            <div className="mb-3 text-[13.5px] font-bold">Bog‘lanish</div>
            {v.phone || v.telegram || v.instagram ? (
              <div className="flex flex-col gap-2">
                {v.phone && <ContactBtn href={`tel:${v.phone.replace(/\s/g, "")}`} icon={Phone} label={v.phone} />}
                {v.telegram && <ContactBtn href={`https://t.me/${v.telegram}`} icon={Send} label={`@${v.telegram}`} />}
                {v.instagram && <ContactBtn href={`https://instagram.com/${v.instagram}`} icon={Instagram} label={`@${v.instagram}`} />}
              </div>
            ) : (
              <p className="text-[13px] text-muted">{v.isDemo ? "Namuna xizmat — aloqa ma’lumoti yo‘q." : "Aloqa ma’lumoti kiritilmagan."}</p>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}

function ContactBtn({ href, icon: Icon, label }: { href: string; icon: typeof Phone; label: string }) {
  return (
    <a href={href} target="_blank" rel="noopener" className="flex h-11 items-center gap-3 rounded-xl border border-line px-3.5 text-[14px] font-semibold transition hover:border-brand hover:text-brand">
      <Icon className="size-4 text-gold" /> {label}
    </a>
  );
}
