"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { Pencil, Search } from "lucide-react";
import { setVendorActive } from "@/app/actions/vendors";
import { VENDOR_CATEGORIES } from "@/lib/wedding-data";
import { cn, formatNumber } from "@/lib/utils";
import { Badge, Card, Empty, type Tone } from "@/components/ui/card";
import { Input } from "@/components/ui/field";
import { VendorCover } from "@/components/services/vendor-cover";
import { Table, Td, Th } from "./ui";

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

const STATUS: Record<string, { label: string; tone: Tone }> = {
  APPROVED: { label: "Katalogda", tone: "ok" },
  PENDING: { label: "Tasdiq kutmoqda", tone: "warn" },
  REJECTED: { label: "Rad etilgan", tone: "rose" },
};

const chip = (on: boolean) =>
  cn(
    "inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium transition-colors",
    on ? "border-ink bg-ink text-white" : "border-line bg-surface text-ink-2 hover:border-faint",
  );

const categoryName = (id: string) => VENDOR_CATEGORIES.find((c) => c.id === id)?.single;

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

  const cover = (r: AdminVendorRow) => (
    <div className="size-11 shrink-0 overflow-hidden rounded-lg bg-line-2">
      <VendorCover category={r.category} image={r.coverImage} name={r.name} />
    </div>
  );
  const badges = (r: AdminVendorRow) => {
    const st = STATUS[r.status] ?? STATUS.APPROVED;
    return (
      <>
        <Badge tone={st.tone}>{st.label}</Badge>
        {r.isDemo && <Badge>namuna</Badge>}
      </>
    );
  };
  const activeSwitch = (r: AdminVendorRow) => (
    <button
      type="button"
      role="switch"
      aria-checked={r.isActive}
      onClick={() => toggle(r)}
      aria-label={r.isActive ? "Katalogdan yashirish" : "Katalogda ko‘rsatish"}
      title={r.isActive ? "Katalogdan yashirish" : "Katalogda ko‘rsatish"}
      className="grid h-10 w-12 shrink-0 place-items-center rounded-full"
    >
      <span className={cn("relative inline-flex h-6 w-10 rounded-full transition-colors", r.isActive ? "bg-brand" : "bg-line")}>
        <span className={cn("absolute top-0.5 size-5 rounded-full bg-white shadow-soft transition-transform", r.isActive ? "translate-x-[18px]" : "translate-x-0.5")} />
      </span>
    </button>
  );
  const edit = (r: AdminVendorRow) => (
    <Link
      href={`/admin/xizmatlar/${r.id}`}
      className="grid size-10 shrink-0 place-items-center rounded-full text-muted transition-colors hover:bg-line-2 hover:text-ink"
      aria-label="Tahrirlash"
      title="Tahrirlash"
    >
      <Pencil className="size-4" />
    </Link>
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
        <div className="relative xl:w-80 xl:shrink-0">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-faint" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nomi yoki hudud bo‘yicha qidirish" aria-label="Nomi yoki hudud bo‘yicha qidirish" className="pl-10" />
        </div>
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0 xl:min-w-0 xl:flex-1">
          <button type="button" onClick={() => setCat("")} aria-pressed={!cat} className={chip(!cat)}>
            Hammasi
            <span className={cn("text-[13px] font-normal tnum", !cat ? "text-white/70" : "text-faint")}>{rows.length}</span>
          </button>
          {VENDOR_CATEGORIES.filter((c) => rows.some((r) => r.category === c.id)).map((c) => (
            <button key={c.id} type="button" onClick={() => setCat(c.id)} aria-pressed={cat === c.id} className={chip(cat === c.id)}>
              {c.single}
            </button>
          ))}
        </div>
      </div>

      {shown.length ? (
        <Card className="overflow-hidden">
          <div className="hidden overflow-x-auto md:block">
            <Table>
              <thead>
                <tr>
                  <Th>Xizmat</Th>
                  <Th className="text-right">Narxi</Th>
                  <Th>Holat</Th>
                  <Th className="text-right">Zayavkalar</Th>
                  <Th className="text-center">Katalogda</Th>
                  <Th>
                    <span className="sr-only">Tahrirlash</span>
                  </Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line-2">
                {shown.map((r) => (
                  <tr key={r.id}>
                    <Td className="py-2.5 align-middle">
                      <div className={cn("flex items-center gap-3", !r.isActive && "opacity-55")}>
                        {cover(r)}
                        <div className="min-w-0">
                          <div className="font-semibold">{r.name}</div>
                          <div className="text-[13px] text-muted">{categoryName(r.category)} · {r.district ?? r.region}</div>
                        </div>
                      </div>
                    </Td>
                    <Td className="py-2.5 text-right align-middle">
                      {r.priceFrom ? (
                        <>
                          <span className="whitespace-nowrap tnum">{formatNumber(r.priceFrom)}</span> <span className="text-muted">so‘mdan</span>
                        </>
                      ) : (
                        <span className="text-faint">—</span>
                      )}
                    </Td>
                    <Td className="py-2.5 align-middle">
                      <div className="flex flex-wrap gap-1">{badges(r)}</div>
                    </Td>
                    <Td className="py-2.5 text-right align-middle tnum">{r.leads > 0 ? <span className="font-semibold">{r.leads}</span> : <span className="text-faint">0</span>}</Td>
                    <Td className="py-1.5 align-middle">
                      <div className="flex justify-center">{activeSwitch(r)}</div>
                    </Td>
                    <Td className="w-px py-1.5 align-middle">{edit(r)}</Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </div>

          <ul className="divide-y divide-line-2 md:hidden">
            {shown.map((r) => (
              <li key={r.id} className="flex items-center gap-3 py-3 pl-4 pr-2">
                <div className={cn("flex min-w-0 flex-1 items-center gap-3", !r.isActive && "opacity-55")}>
                  {cover(r)}
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[15px] font-semibold">{r.name}</div>
                    <div className="truncate text-[13px] text-muted">
                      {categoryName(r.category)} · {r.district ?? r.region}
                      {r.priceFrom ? ` · ${formatNumber(r.priceFrom)} so‘mdan` : ""}
                    </div>
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {badges(r)}
                      {r.leads > 0 && <Badge tone="brand">{r.leads} zayavka</Badge>}
                    </div>
                  </div>
                </div>
                <div className="flex shrink-0 items-center">
                  {activeSwitch(r)}
                  {edit(r)}
                </div>
              </li>
            ))}
          </ul>
        </Card>
      ) : (
        <Empty title="Hech narsa topilmadi." />
      )}
    </div>
  );
}
