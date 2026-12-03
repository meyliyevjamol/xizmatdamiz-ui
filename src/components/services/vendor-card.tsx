import Link from "next/link";
import { BadgeCheck, Star } from "lucide-react";
import type { VendorCardData } from "@/lib/vendors";
import { formatCompact } from "@/lib/utils";
import { PRICE_UNITS, vendorCategory } from "@/lib/wedding-data";
import { VendorCover } from "./vendor-cover";

export function VendorCard({ v, href }: { v: VendorCardData; href?: string }) {
  const c = vendorCategory(v.category);
  const meta = [c.single, v.district ? `${v.district}, ${v.region}` : v.region, v.capacityMax ? `${v.capacityMax} kishigacha` : null].filter(Boolean).join(" · ");
  return (
    <Link href={href ?? `/xizmatlar/${v.slug}`} className="group flex flex-col">
      <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-line-2 ring-1 ring-inset ring-ink/5 transition-shadow duration-300 group-hover:shadow-lift">
        <VendorCover category={v.category} image={v.coverImage} name={v.name} className="transition-transform duration-700 ease-out group-hover:scale-105" />
        {v.isDemo && <span className="absolute left-2.5 top-2.5 rounded-full bg-surface/95 px-2 py-0.5 text-xs font-medium text-ink-2">Namuna</span>}
      </div>
      <div className="pt-3">
        <div className="flex items-start justify-between gap-3">
          <h3 className="flex min-w-0 items-center gap-1 text-[15px] font-semibold">
            <span className="truncate group-hover:underline">{v.name}</span>
            {v.isVerified && <BadgeCheck className="size-4 shrink-0 text-brand" aria-label="Tasdiqlangan" />}
          </h3>
          {v.rating > 0 && (
            <span className="flex shrink-0 items-center gap-1 text-sm font-medium tnum">
              <Star className="size-3.5 fill-star text-star" /> {v.rating.toFixed(1)}
            </span>
          )}
        </div>
        <div className="mt-0.5 truncate text-[13px] text-muted">{meta}</div>
        <div className="mt-1.5 text-sm text-ink-2">
          <span className="text-[15px] font-semibold text-ink tnum">{formatCompact(v.priceFrom)} so‘mdan</span>
          {PRICE_UNITS[v.priceUnit] && <span className="text-muted"> · {PRICE_UNITS[v.priceUnit]}</span>}
        </div>
      </div>
    </Link>
  );
}
