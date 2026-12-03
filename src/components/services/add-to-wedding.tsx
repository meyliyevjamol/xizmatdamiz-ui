"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Check, Loader2, Plus } from "lucide-react";
import { toast } from "sonner";
import { addVendorToWedding } from "@/app/actions/vendors";
import { cn, formatNumber } from "@/lib/utils";
import { PRICE_UNITS, type ScopeT } from "@/lib/wedding-data";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/field";
import { ScopePicker } from "@/components/cabinet/scope-picker";

export type WeddingOpt = { id: string; label: string; date: string | null };
type Pkg = { id: string; name: string; price: number; unit: string; description: string | null };

export function AddToWedding({
  vendorId,
  packages,
  weddings,
  busy,
  loggedIn,
  next,
  defaultWeddingId,
}: {
  vendorId: string;
  packages: Pkg[];
  weddings: WeddingOpt[];
  busy: string[];
  loggedIn: boolean;
  next: string;
  defaultWeddingId?: string;
}) {
  const [weddingId, setWeddingId] = useState(defaultWeddingId ?? weddings[0]?.id ?? "");
  const [pkg, setPkg] = useState<string | null>(packages[0]?.id ?? null);
  const [scope, setScope] = useState<ScopeT>("SIDE");
  const [done, setDone] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const w = weddings.find((x) => x.id === weddingId);
  const conflict = w?.date && busy.includes(w.date);

  if (!loggedIn)
    return (
      <div className="flex flex-col gap-2">
        <Link href={`/kirish?next=${encodeURIComponent(next)}`} className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-brand text-[15px] font-bold text-white hover:bg-brand-600">
          <Plus className="size-5" /> To‘yimga qo‘shish
        </Link>
        <p className="text-center text-[12px] text-muted">Byudjetga qo‘shish uchun kiring</p>
      </div>
    );

  if (!weddings.length)
    return (
      <Link href="/kabinet" className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-brand text-[15px] font-bold text-white hover:bg-brand-600">
        <Plus className="size-5" /> Avval to‘y qo‘shing
      </Link>
    );

  return (
    <div className="flex flex-col gap-3">
      {packages.length > 0 && (
        <div className="flex flex-col gap-1.5">
          {packages.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPkg(p.id)}
              className={cn("flex items-start gap-3 rounded-xl border p-3 text-left transition", pkg === p.id ? "border-brand bg-brand-50/60 ring-1 ring-brand" : "border-line hover:border-faint/60")}
            >
              <span className={cn("mt-0.5 grid size-4 shrink-0 place-items-center rounded-full border-[1.5px]", pkg === p.id ? "border-brand bg-brand" : "border-line")}>
                {pkg === p.id && <span className="size-1.5 rounded-full bg-white" />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[13.5px] font-bold">{p.name}</span>
                {p.description && <span className="block text-[12px] leading-snug text-muted">{p.description}</span>}
              </span>
              <span className="shrink-0 text-right text-[13.5px] font-extrabold tnum">
                {formatNumber(p.price)}
                {PRICE_UNITS[p.unit] && <span className="block text-[10.5px] font-semibold text-muted">{PRICE_UNITS[p.unit]}</span>}
              </span>
            </button>
          ))}
        </div>
      )}
      {weddings.length > 1 && (
        <Select value={weddingId} onChange={(e) => setWeddingId(e.target.value)}>
          {weddings.map((x) => (
            <option key={x.id} value={x.id}>{x.label}</option>
          ))}
        </Select>
      )}
      <div className="flex flex-col gap-1.5">
        <span className="text-[12.5px] font-semibold text-muted">Byudjetda kim ko‘radi?</span>
        <ScopePicker value={scope} onChange={setScope} labels />
      </div>
      {conflict && <div className="rounded-xl bg-rose-50 px-3 py-2 text-[12.5px] font-medium text-rose ring-1 ring-rose/15">Diqqat: to‘y sanangizda bu xizmat band ko‘rinadi.</div>}
      {done ? (
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-center gap-2 rounded-xl bg-ok-50 py-3 text-[14px] font-bold text-ok">
            <Check className="size-5" /> Byudjetga qo‘shildi
          </div>
          <Link href={`/kabinet/${done}/xarajatlar`} className="text-center text-[13px] font-semibold text-brand hover:underline">Xarajatlarni ko‘rish →</Link>
        </div>
      ) : (
        <Button
          size="lg"
          disabled={pending || !weddingId}
          onClick={() =>
            start(async () => {
              const r = await addVendorToWedding(weddingId, vendorId, pkg, scope);
              if (r.error) toast.error(r.error);
              else {
                setDone(weddingId);
                toast.success("Xarajatlar ro‘yxatiga qo‘shildi");
              }
            })
          }
        >
          {pending ? <Loader2 className="animate-spin" /> : <Plus />} To‘yimga qo‘shish
        </Button>
      )}
    </div>
  );
}
