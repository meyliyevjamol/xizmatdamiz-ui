"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { Pencil, Search } from "lucide-react";
import { setVendorActive } from "@/app/actions/vendors";
import { VENDOR_CATEGORIES } from "@/lib/wedding-data";
import { cn, formatNumber } from "@/lib/utils";
import { VendorCover } from "@/components/services/vendor-cover";

export type AdminVendorRow = {
  id: string;
  slug: string;
  name: string;
  category: string;
  region: string;
  district: string | null;
  priceFrom: number;
  coverImage: string | null;
  status: string;
  isActive: boolean;
  isDemo: boolean;
  leads: number;
};

const STATUS: Record<string, { label: string; cls: string }> = {
  APPROVED: { label: "Katalogda", cls: "bg-ok-50 text-ok" },
  PENDING: { label: "Tasdiq kutmoqda", cls: "bg-gold-50 text-gold-600" },
  REJECTED: { label: "Rad etilgan", cls: "bg-rose-50 text-rose" },
};

export function VendorList({ rows: initial }: { rows: AdminVendorRow[] }) {
  const [rows, setRows] = useState(initial);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const [, start] = useTransition();
  const shown = useMemo(
    () => rows.filter((r) => (!cat || r.category === cat) && (!q || `${r.name} ${r.region} ${r.district ?? ""}`.toLowerCase().includes(q.toLowerCase()))),
    [rows, q, cat],
  );
  const toggle = (r: AdminVendorRow) => {
    setRows((xs) => xs.map((x) => (x.id === r.id ? { ...x, isActive: !x.isActive } : x)));
    start(() => setVendorActive(r.id, !r.isActive));
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-faint" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nomi yoki hudud bo‘yicha qidirish" className="h-12 w-full rounded-2xl border border-line bg-surface pl-10 pr-3 text-[15px] outline-none focus:border-brand" />
      </div>
      <div className="-mx-4 flex gap-1.5 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0">
        <button onClick={() => setCat("")} className={cn("h-9 shrink-0 rounded-full px-3.5 text-[13px] font-bold", !cat ? "bg-ink text-white" : "bg-surface ring-1 ring-line")}>
          Hammasi · {rows.length}
        </button>
        {VENDOR_CATEGORIES.filter((c) => rows.some((r) => r.category === c.id)).map((c) => (
          <button key={c.id} onClick={() => setCat(c.id)} className={cn("h-9 shrink-0 rounded-full px-3.5 text-[13px] font-bold", cat === c.id ? "bg-ink text-white" : "bg-surface ring-1 ring-line")}>
            {c.single}
          </button>
        ))}
      </div>
      <ul className="divide-y divide-line overflow-hidden rounded-3xl border border-line bg-surface">
        {shown.map((r) => {
          const st = STATUS[r.status] ?? STATUS.APPROVED;
          return (
            <li key={r.id} className={cn("flex items-center gap-3 px-3.5 py-3", !r.isActive && "opacity-55")}>
              <div className="size-14 shrink-0 overflow-hidden rounded-xl">
                <VendorCover category={r.category} image={r.coverImage} name={r.name} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-[15px] font-bold">{r.name}</div>
                <div className="truncate text-[12.5px] text-muted">
                  {VENDOR_CATEGORIES.find((c) => c.id === r.category)?.single} · {r.district ?? r.region}
                  {r.priceFrom ? ` · ${formatNumber(r.priceFrom)} so‘mdan` : ""}
                </div>
                <div className="mt-1 flex flex-wrap gap-1">
                  <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-bold", st.cls)}>{st.label}</span>
                  {r.isDemo && <span className="rounded-full bg-line-2 px-2 py-0.5 text-[11px] font-bold text-muted">namuna</span>}
                  {r.leads > 0 && <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-bold text-brand">{r.leads} zayavka</span>}
                </div>
              </div>
              <button
                type="button"
                onClick={() => toggle(r)}
                aria-label={r.isActive ? "Katalogdan yashirish" : "Katalogda ko‘rsatish"}
                className={cn("relative h-7 w-12 shrink-0 rounded-full transition", r.isActive ? "bg-ok" : "bg-line")}
              >
                <span className={cn("absolute top-0.5 size-6 rounded-full bg-white shadow transition-all", r.isActive ? "left-[22px]" : "left-0.5")} />
              </button>
              <Link href={`/admin/xizmatlar/${r.id}`} className="grid size-10 shrink-0 place-items-center rounded-xl bg-line-2 text-ink-2" aria-label="Tahrirlash">
                <Pencil className="size-4" />
              </Link>
            </li>
          );
        })}
        {!shown.length && <li className="px-5 py-10 text-center text-[14px] text-muted">Hech narsa topilmadi.</li>}
      </ul>
    </div>
  );
}
