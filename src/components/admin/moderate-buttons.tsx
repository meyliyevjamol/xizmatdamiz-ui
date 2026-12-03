"use client";

import { useState, useTransition } from "react";
import { Check, Loader2, X } from "lucide-react";
import { setVendorStatus } from "@/app/actions/vendors";
import { VENDOR_CATEGORIES } from "@/lib/wedding-data";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/field";

/** Approve into a catalog group (category) or reject. */
export function ModerateButtons({ id, category }: { id: string; category?: string }) {
  const [pending, start] = useTransition();
  const [cat, setCat] = useState(category ?? "");
  return (
    <div className="flex w-full flex-col gap-2.5">
      {category !== undefined && (
        <label className="flex items-center gap-3">
          <span className="shrink-0 text-[13px] font-medium text-ink-2">Guruh</span>
          <span className="block min-w-0 flex-1">
            <Select value={cat} onChange={(e) => setCat(e.target.value)}>
              {VENDOR_CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>{c.label}</option>
              ))}
            </Select>
          </span>
        </label>
      )}
      <div className="flex gap-1">
        <Button onClick={() => start(() => setVendorStatus(id, "APPROVED", cat || undefined))} disabled={pending} className="min-w-0 flex-1 px-3.5">
          {pending ? <Loader2 className="animate-spin" /> : <Check />}
          <span className="truncate">Tasdiqlash va qo‘shish</span>
        </Button>
        <Button variant="danger" onClick={() => start(() => setVendorStatus(id, "REJECTED"))} disabled={pending} className="px-3" aria-label="Rad etish">
          <X /> Rad
        </Button>
      </div>
    </div>
  );
}
