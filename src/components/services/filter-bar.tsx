"use client";

import { useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Loader2, Search, SlidersHorizontal, Users, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { REGIONS, vendorCategory } from "@/lib/wedding-data";
import { districtsOf } from "@/lib/districts";
import { DatePicker } from "@/components/ui/date-picker";
import { Input, Select } from "@/components/ui/field";
import { CategoryPicker } from "./category-picker";

/**
 * Catalog filters. Phones: search + a “Filtr” button (region, date, guests, sort fold away);
 * wide screens: everything in one row. Categories are an icon grid below.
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

  const fieldCls = "border-transparent bg-paper shadow-none";
  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-2xl border border-line bg-surface p-2 shadow-soft">
        <div className="flex gap-2">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-faint" />
            <Input
              defaultValue={sp.get("q") ?? ""}
              placeholder="Nomi bo‘yicha qidirish"
              enterKeyHint="search"
              className={cn(fieldCls, "pl-10")}
              onKeyDown={(e) => e.key === "Enter" && set("q", (e.target as HTMLInputElement).value.trim() || null)}
              onBlur={(e) => (e.target.value.trim() || null) !== sp.get("q") && set("q", e.target.value.trim() || null)}
            />
          </div>
          <button
            type="button"
            onClick={() => setOpen(!open)}
            aria-expanded={open}
            className={cn("flex h-11 shrink-0 items-center gap-2 rounded-xl px-3.5 text-[14px] font-bold transition lg:hidden", open || extra ? "bg-ink text-white" : "bg-paper text-ink-2")}
          >
            <SlidersHorizontal className="size-4" />
            Filtr
            {!!extra && <span className="grid size-5 place-items-center rounded-full bg-white text-[11px] text-ink tnum">{extra}</span>}
          </button>
        </div>

        <div className={cn("mt-2 grid gap-2 sm:grid-cols-2 lg:mt-2 lg:grid lg:grid-cols-[1.4fr_1fr_0.7fr_0.9fr]", open ? "grid" : "hidden")}>
          <div className={sp.get("hudud") ? "grid grid-cols-2 gap-2" : ""}>
            <Select value={sp.get("hudud") ?? ""} onChange={(e) => apply({ hudud: e.target.value || null, tuman: null })} className={fieldCls} aria-label="Hudud">
              <option value="">Barcha hududlar</option>
              {REGIONS.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </Select>
            {sp.get("hudud") && (
              <Select value={sp.get("tuman") ?? ""} onChange={(e) => set("tuman", e.target.value || null)} className={fieldCls} aria-label="Tuman">
                <option value="">Barcha tumanlar</option>
                {districtsOf(sp.get("hudud")).map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </Select>
            )}
          </div>
          <DatePicker value={sp.get("sana") ?? ""} onChange={(d) => set("sana", d || null)} placeholder="Bo‘sh sana" minToday className="[&_button]:border-transparent [&_button]:bg-paper [&_button]:shadow-none" />
          <div className="relative">
            <Users className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-faint" />
            <Input
              type="number"
              inputMode="numeric"
              min={1}
              defaultValue={sp.get("mehmon") ?? ""}
              placeholder="Mehmonlar soni"
              className={cn(fieldCls, "pl-10 tnum")}
              onBlur={(e) => (e.target.value || null) !== sp.get("mehmon") && set("mehmon", e.target.value || null)}
              onKeyDown={(e) => e.key === "Enter" && set("mehmon", (e.target as HTMLInputElement).value || null)}
            />
          </div>
          <Select value={sp.get("saralash") ?? ""} onChange={(e) => set("saralash", e.target.value || null)} className={fieldCls} aria-label="Saralash">
            <option value="">Reyting bo‘yicha</option>
            <option value="arzon">Avval arzonlari</option>
            <option value="qimmat">Avval qimmatlari</option>
          </Select>
        </div>
      </div>

      <div>
        <div className="mb-2 flex items-center justify-between px-0.5">
          <span className="text-[14px] font-bold">Xizmat turi</span>
          {cat && (
            <button type="button" onClick={() => set("tur", null)} className="flex items-center gap-1 text-[13px] font-semibold text-brand">
              <X className="size-3.5" /> Hammasi
            </button>
          )}
        </div>
        <CategoryPicker value={cat} counts={counts} onChange={(id) => set("tur", id)} />
      </div>

      <div className="flex min-h-5 items-center gap-2 text-[13px] text-muted">
        {pending && <Loader2 className="size-4 animate-spin text-brand" />}
        <span>
          <b className="text-ink tnum">{total}</b> ta {cat ? vendorCategory(cat).single.toLowerCase() : "xizmat"} topildi
          {sp.get("hudud") && <> · {sp.get("tuman") ?? sp.get("hudud")}</>}
          {sp.get("sana") && <> · <b className="text-ink">{sp.get("sana")}</b> kuni bo‘shlari</>}
        </span>
      </div>
    </div>
  );
}
