"use client";

import { useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Loader2, Search, SlidersHorizontal, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import { REGIONS, vendorCategory } from "@/lib/wedding-data";
import { districtsOf } from "@/lib/districts";
import { DatePicker } from "@/components/ui/date-picker";
import { Input, Select } from "@/components/ui/field";
import { CategoryPicker } from "./category-picker";

/**
 * Catalog filters. Phones: search + a “Filtr” button (region, date, guests, sort fold away);
 * wide screens: everything in one row. Categories are chips below.
 */
export function FilterBar({ total, counts }: { total: number; counts?: Record<string, number> }) {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  const [pending, start] = useTransition();
  const [open, setOpen] = useState(false);

  const apply = (patch: Record<string, string | null>) => {
    const p = new URLSearchParams(sp.toString());
    for (const [k, v] of Object.entries(patch)) {
      if (v) p.set(k, v);
      else p.delete(k);
    }
    start(() => router.replace(`${pathname}?${p.toString()}`, { scroll: false }));
  };
  const set = (k: string, v: string | null) => apply({ [k]: v });
  const cat = sp.get("tur");
  const extra = ["hudud", "sana", "mehmon", "saralash"].filter((k) => sp.get(k)).length;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2 lg:flex-row">
        <div className="flex gap-2 lg:min-w-0 lg:flex-[1.3]">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-[18px] -translate-y-1/2 text-faint" />
            <Input
              defaultValue={sp.get("q") ?? ""}
              placeholder="Nomi bo‘yicha qidirish"
              enterKeyHint="search"
              aria-label="Qidirish"
              className="pl-10"
              onKeyDown={(e) => e.key === "Enter" && set("q", (e.target as HTMLInputElement).value.trim() || null)}
              onBlur={(e) => (e.target.value.trim() || null) !== sp.get("q") && set("q", e.target.value.trim() || null)}
            />
          </div>
          <button
            type="button"
            onClick={() => setOpen(!open)}
            aria-expanded={open}
            className={cn("flex h-11 shrink-0 items-center gap-2 rounded-xl border px-3.5 text-sm font-medium transition-colors lg:hidden", open || extra ? "border-ink bg-ink text-white" : "border-line bg-surface text-ink-2")}
          >
            <SlidersHorizontal className="size-4" />
            Filtr
            {!!extra && <span className="grid size-5 place-items-center rounded-full bg-white text-xs font-semibold text-ink tnum">{extra}</span>}
          </button>
        </div>

        <div className={cn("gap-2 sm:grid-cols-2 lg:grid lg:flex-[3] lg:grid-cols-[1.4fr_1fr_0.8fr_0.9fr]", open ? "grid" : "hidden")}>
          <div className={sp.get("hudud") ? "grid grid-cols-2 gap-2" : ""}>
            <Select value={sp.get("hudud") ?? ""} onChange={(e) => apply({ hudud: e.target.value || null, tuman: null })} aria-label="Hudud">
              <option value="">Barcha hududlar</option>
              {REGIONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </Select>
            {sp.get("hudud") && (
              <Select value={sp.get("tuman") ?? ""} onChange={(e) => set("tuman", e.target.value || null)} aria-label="Tuman">
                <option value="">Barcha tumanlar</option>
                {districtsOf(sp.get("hudud")).map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </Select>
            )}
          </div>
          <DatePicker value={sp.get("sana") ?? ""} onChange={(d) => set("sana", d || null)} placeholder="Bo‘sh sana" minToday />
          <div className="relative">
            <Users className="pointer-events-none absolute left-3.5 top-1/2 size-[18px] -translate-y-1/2 text-faint" />
            <Input
              type="number"
              inputMode="numeric"
              min={1}
              defaultValue={sp.get("mehmon") ?? ""}
              placeholder="Mehmonlar"
              aria-label="Mehmonlar soni"
              className="pl-10 tnum"
              onBlur={(e) => (e.target.value || null) !== sp.get("mehmon") && set("mehmon", e.target.value || null)}
              onKeyDown={(e) => e.key === "Enter" && set("mehmon", (e.target as HTMLInputElement).value || null)}
            />
          </div>
          <Select value={sp.get("saralash") ?? ""} onChange={(e) => set("saralash", e.target.value || null)} aria-label="Saralash">
            <option value="">Reyting bo‘yicha</option>
            <option value="arzon">Avval arzonlari</option>
            <option value="qimmat">Avval qimmatlari</option>
          </Select>
        </div>
      </div>

      <CategoryPicker value={cat} counts={counts} onChange={(id) => set("tur", id)} />

      <div className="flex min-h-5 items-center gap-2 text-sm text-muted" aria-live="polite">
        {pending && <Loader2 className="size-4 animate-spin text-brand" />}
        <span>
          <span className="font-semibold text-ink tnum">{total}</span> ta {cat ? vendorCategory(cat).single.toLowerCase() : "xizmat"} topildi
          {sp.get("hudud") && <> · {sp.get("tuman") ?? sp.get("hudud")}</>}
          {sp.get("sana") && (
            <>
              {" "}
              · <span className="font-medium text-ink">{sp.get("sana")}</span> kuni bo‘shlari
            </>
          )}
        </span>
      </div>
    </div>
  );
}
