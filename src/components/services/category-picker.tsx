"use client";

import Link from "next/link";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { VENDOR_CATEGORIES } from "@/lib/wedding-data";
import { CategoryIcon } from "./category-icon";

type Props = {
  value: string | null;
  /** vendors per category (shown under the label when there are any) */
  counts?: Record<string, number>;
  /** either a click handler (filters in place) or a page to link to with ?tur=<id> (usable from server components) */
  onChange?: (id: string | null) => void;
  hrefBase?: string;
  className?: string;
};

/** All categories at once as an icon grid — 4×3 on phones, 6×2 on tablets, one row on wide screens; nothing is cut off at the edge. */
export function CategoryPicker({ value, counts, onChange, hrefBase, className }: Props) {
  return (
    <div className={cn("grid grid-cols-4 gap-2 sm:grid-cols-6 lg:grid-cols-12", className)} role="radiogroup" aria-label="Xizmat turi">
      {VENDOR_CATEGORIES.map((c) => {
        const on = value === c.id;
        const n = counts?.[c.id];
        const next = on ? null : c.id;
        const body = (
          <>
            <span
              className={cn("relative grid size-11 place-items-center rounded-2xl transition", on ? "text-white" : "")}
              style={on ? { background: c.color } : { background: `${c.color}14`, color: c.color }}
            >
              <CategoryIcon category={c.id} className="size-[21px]" />
              {on && (
                <span className="absolute -right-1 -top-1 grid size-[18px] place-items-center rounded-full bg-ink text-white ring-2 ring-surface">
                  <Check className="size-3" strokeWidth={3} />
                </span>
              )}
            </span>
            <span className={cn("line-clamp-2 text-[11.5px] font-semibold leading-[1.2]", on ? "text-ink" : "text-ink-2")}>{c.single}</span>
            {!!n && <span className="text-[10.5px] font-semibold text-faint tnum">{n} ta</span>}
          </>
        );
        const cls = cn(
          "flex min-w-0 flex-col items-center gap-1.5 rounded-2xl px-1 pb-2 pt-2.5 text-center transition active:scale-[0.97]",
          on ? "bg-surface shadow-soft ring-2 ring-ink/80" : "bg-surface ring-1 ring-line hover:ring-faint/60",
        );
        return hrefBase ? (
          <Link key={c.id} href={next ? `${hrefBase}?tur=${next}` : hrefBase} role="radio" aria-checked={on} className={cls}>
            {body}
          </Link>
        ) : (
          <button key={c.id} type="button" role="radio" aria-checked={on} onClick={() => onChange?.(next)} className={cls}>
            {body}
          </button>
        );
      })}
    </div>
  );
}
