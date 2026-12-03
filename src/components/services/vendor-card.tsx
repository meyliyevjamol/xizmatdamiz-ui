import Link from "next/link";
import { BadgeCheck, MapPin, Star, Users } from "lucide-react";
import type { VendorCardData } from "@/lib/vendors";
import { formatCompact } from "@/lib/utils";
import { PRICE_UNITS, vendorCategory } from "@/lib/wedding-data";
import { VendorCover } from "./vendor-cover";

export function VendorCard({ v, href }: { v: VendorCardData; href?: string }) {
  const c = vendorCategory(v.category);
  return (
    <Link href={href ?? `/xizmatlar/${v.slug}`} className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-soft transition duration-200 hover:-translate-y-1 hover:shadow-lift">
      <div className="relative aspect-[4/3] overflow-hidden">
        <div className="size-full transition duration-500 group-hover:scale-[1.04]">
          <VendorCover category={v.category} image={v.coverImage} name={v.name} />
        </div>
        <div className="absolute left-3 top-3 flex gap-1.5">
          <span className="rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-bold text-ink shadow-sm backdrop-blur">{c.single}</span>
          {v.isDemo && <span className="rounded-full bg-ink/70 px-2 py-1 text-[10.5px] font-bold text-white backdrop-blur">Namuna</span>}
        </div>
        {v.rating > 0 && (
          <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-white/90 px-2 py-1 text-[11.5px] font-bold text-ink shadow-sm backdrop-blur">
            <Star className="size-3 fill-gold text-gold" /> {v.rating.toFixed(1)}
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start gap-1.5">
          <h3 className="line-clamp-1 text-[15.5px] font-bold tracking-tight">{v.name}</h3>
          {v.isVerified && <BadgeCheck className="mt-0.5 size-4 shrink-0 text-brand" aria-label="Tasdiqlangan" />}
        </div>
        <div className="mt-1 flex items-center gap-3 text-[12.5px] text-muted">
          <span className="inline-flex min-w-0 items-center gap-1">
            <MapPin className="size-3.5 shrink-0" />
            <span className="truncate">{v.district ? `${v.district}, ` : ""}{v.region}</span>
          </span>
          {v.capacityMax && (
            <span className="inline-flex shrink-0 items-center gap-1">
              <Users className="size-3.5" /> {v.capacityMax}
            </span>
          )}
        </div>
        <div className="mt-auto flex items-end justify-between pt-4">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-faint">narxi</div>
            <div className="text-[17px] font-extrabold tracking-tight tnum">
              {formatCompact(v.priceFrom)} <span className="text-[12px] font-semibold text-muted">so‘mdan</span>
            </div>
          </div>
          {PRICE_UNITS[v.priceUnit] && <span className="rounded-full bg-gold-50 px-2 py-0.5 text-[11px] font-bold text-gold-600">{PRICE_UNITS[v.priceUnit]}</span>}
        </div>
      </div>
    </Link>
  );
}
