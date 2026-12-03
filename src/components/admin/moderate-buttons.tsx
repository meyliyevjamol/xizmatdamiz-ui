"use client";

import { useState, useTransition } from "react";
import { Check, Loader2, X } from "lucide-react";
import { setVendorStatus } from "@/app/actions/vendors";
import { VENDOR_CATEGORIES } from "@/lib/wedding-data";

/** Approve into a catalog group (category) or reject. */
export function ModerateButtons({ id, category }: { id: string; category?: string }) {
  const [pending, start] = useTransition();
  const [cat, setCat] = useState(category ?? "");
  return (
    <div className="flex w-full flex-col gap-2">
      {category !== undefined && (
        <label className="flex items-center gap-2 text-[13px] font-semibold text-ink-2">
          Guruh:
          <select value={cat} onChange={(e) => setCat(e.target.value)} className="h-10 flex-1 rounded-xl border border-line bg-surface px-2.5 text-[14px] font-semibold outline-none focus:border-brand">
            {VENDOR_CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>{c.label}</option>
            ))}
          </select>
        </label>
      )}
      <div className="flex gap-2">
        <button
          onClick={() => start(() => setVendorStatus(id, "APPROVED", cat || undefined))}
          disabled={pending}
          className="flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl bg-ok px-3 text-[14px] font-bold text-white"
        >
          {pending ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />} Tasdiqlash va qo‘shish
        </button>
        <button onClick={() => start(() => setVendorStatus(id, "REJECTED"))} disabled={pending} className="flex h-11 items-center gap-1 rounded-xl bg-rose-50 px-3.5 text-[14px] font-bold text-rose" aria-label="Rad etish">
          <X className="size-4" /> Rad
        </button>
      </div>
    </div>
  );
}
