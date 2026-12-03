"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Check, Loader2, Plus } from "lucide-react";
import { toast } from "sonner";
import { addVendorToWedding } from "@/app/actions/vendors";
import { cn, formatNumber } from "@/lib/utils";
import { PRICE_UNITS, type ScopeT } from "@/lib/wedding-data";
import { Button, ButtonLink } from "@/components/ui/button";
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
        <ButtonLink href={`/kirish?next=${encodeURIComponent(next)}`} variant="secondary" size="lg" className="w-full">
          <Plus /> To‘yimga qo‘shish
        </ButtonLink>
        <p className="text-center text-[13px] text-muted">Byudjetga qo‘shish uchun kiring</p>
      </div>
    );

  if (!weddings.length)
    return (
      <ButtonLink href="/kabinet" variant="secondary" size="lg" className="w-full">
        <Plus /> Avval to‘y qo‘shing
      </ButtonLink>
    );

  return (
    <div className="flex flex-col gap-4">
      {packages.length > 0 && (
        <div className="flex flex-col gap-1.5" role="radiogroup" aria-label="Paket">
          {packages.map((p) => {
            const on = pkg === p.id;
            return (
              <button
                key={p.id}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => setPkg(p.id)}
                className={cn("flex items-start gap-3 rounded-xl border p-3 text-left transition-colors", on ? "border-brand bg-brand-50" : "border-line hover:border-faint")}
              >
                <span className={cn("mt-0.5 grid size-[18px] shrink-0 place-items-center rounded-full border-2", on ? "border-brand bg-brand" : "border-faint")}>{on && <span className="size-1.5 rounded-full bg-white" />}</span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold">{p.name}</span>
                  {p.description && <span className="mt-0.5 block text-[13px] leading-snug text-muted">{p.description}</span>}
                </span>
                <span className="shrink-0 text-right text-sm font-semibold tnum">
                  {formatNumber(p.price)}
                  {PRICE_UNITS[p.unit] && <span className="block text-xs font-normal text-muted">{PRICE_UNITS[p.unit]}</span>}
                </span>
              </button>
            );
          })}
        </div>
      )}
      {weddings.length > 1 && (
        <Select value={weddingId} onChange={(e) => setWeddingId(e.target.value)} aria-label="To‘y">
          {weddings.map((x) => (
            <option key={x.id} value={x.id}>
              {x.label}
            </option>
          ))}
        </Select>
      )}
      <div className="flex flex-col gap-1.5">
        <span className="text-[13px] font-medium text-ink-2">Byudjetda kim ko‘radi?</span>
        <ScopePicker value={scope} onChange={setScope} labels />
      </div>
      {conflict && (
        <div role="alert" className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-[13px] font-medium text-rose">
          Diqqat: to‘y sanangizda bu xizmat band ko‘rinadi.
        </div>
      )}
      {done ? (
        <div className="flex flex-col gap-2 rounded-xl bg-ok-50 px-4 py-3 text-center">
          <div className="flex items-center justify-center gap-2 text-sm font-semibold text-ok">
            <Check className="size-[18px]" strokeWidth={2.5} /> Byudjetga qo‘shildi
          </div>
          <Link href={`/kabinet/${done}/xarajatlar`} className="text-[13px] font-semibold text-brand hover:underline">
            Xarajatlarni ko‘rish
          </Link>
        </div>
      ) : (
        <Button
          variant="secondary"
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
