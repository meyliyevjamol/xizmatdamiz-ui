"use client";

import Link from "next/link";
import { cn } from "@/lib/utils";
import { VENDOR_CATEGORIES } from "@/lib/wedding-data";
import { CategoryIcon } from "./category-icon";

type Props = {
  value: string | null;
  /** vendors per category (shown next to the label when there are any) */
  counts?: Record<string, number>;
  /** either a click handler (filters in place) or a page to link to with ?tur=<id> (usable from server components) */
  onChange?: (id: string | null) => void;
  hrefBase?: string;
  className?: string;
};

/** Every category as a chip. The chips wrap, so nothing is hidden behind a sideways scroll. */
export function CategoryPicker({ value, counts, onChange, hrefBase, className }: Props) {
  return (
    <div className={cn("flex flex-wrap gap-2", className)} role="radiogroup" aria-label="Xizmat turi">
      {VENDOR_CATEGORIES.map((c) => {
        const on = value === c.id;
        const n = counts?.[c.id];
        const next = on ? null : c.id;
        const body = (
          <>
            <CategoryIcon category={c.id} className={cn("size-[18px] shrink-0", !on && "text-muted")} />
            {c.single}
            {!!n && <span className={cn("text-[13px] font-normal tnum", on ? "text-white/70" : "text-faint")}>{n}</span>}
          </>
        );
        const cls = cn(
          "inline-flex h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-full border px-3.5 text-sm font-medium transition-colors",
          on ? "border-ink bg-ink text-white" : "border-line bg-surface text-ink-2 hover:border-faint",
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
