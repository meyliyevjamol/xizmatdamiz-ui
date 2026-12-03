"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Download, EyeOff, Handshake, Lock, Pencil, Plus, Printer, Store, Trash2, Users, Wallet } from "lucide-react";
import { toast } from "sonner";
import { addExpense, deleteExpense, updateExpense, updateWedding, type ExpensePatch } from "@/app/actions/wedding";
import type { ExpenseRow } from "@/lib/queries";
import { cn, formatCompact, formatNumber, formatSum, parseNumber } from "@/lib/utils";
import { STAGES, STAGE_COLORS, expenseTotal, scopeOf, type ScopeT } from "@/lib/wedding-data";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { Sheet } from "@/components/ui/sheet";
import { ScopePicker } from "./scope-picker";

type Side = "KUYOV" | "KELIN";
type Filter = "ALL" | "UNPAID" | "PRIVATE" | "OTHER";
const SIDE_NAME: Record<Side, string> = { KUYOV: "Kuyov tomoni", KELIN: "Kelin tomoni" };

type Draft = { id: string | null; stage: number; title: string; planned: number; paid: number; unit: "FIXED" | "PER_PERSON"; scope: ScopeT };

export function ExpenseCalculator({
  weddingId,
  initialItems,
  initialGuests,
  initialBudget,
  title,
  mySide,
  otherShare,
  otherSummary,
  canEdit,
  canEditBudget,
  canEditGuests,
}: {
  weddingId: string;
  initialItems: ExpenseRow[];
  initialGuests: number;
  initialBudget: number;
  title: string;
  mySide: Side;
  otherShare: "HIDDEN" | "SUMMARY" | "FULL";
  otherSummary: number | null;
  canEdit: boolean;
  canEditBudget: boolean;
  canEditGuests: boolean;
}) {
  const router = useRouter();
  const other: Side = mySide === "KUYOV" ? "KELIN" : "KUYOV";
  const [items, setItems] = useState(initialItems);
  const [guests, setGuests] = useState(initialGuests);
  const [budget, setBudget] = useState(initialBudget);
  const [filter, setFilter] = useState<Filter>("ALL");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [viewing, setViewing] = useState<ExpenseRow | null>(null);
  const [settings, setSettings] = useState(false);
  const [pending, start] = useTransition();

  const isOther = (x: ExpenseRow) => x.payer === other;
  const mine = items.filter((x) => !isOther(x));
  const planned = mine.reduce((s, x) => s + expenseTotal(x, guests), 0);
  const paid = mine.reduce((s, x) => s + x.paid, 0);
  const otherTotal = otherShare === "FULL" ? items.filter(isOther).reduce((s, x) => s + expenseTotal(x, guests), 0) : otherSummary;
  const left = budget - planned;

  const visible = (x: ExpenseRow) => {
    if (filter === "OTHER") return isOther(x);
    if (isOther(x)) return false;
    if (filter === "UNPAID") return expenseTotal(x, guests) - x.paid > 0;
    if (filter === "PRIVATE") return scopeOf(x) === "PRIVATE";
    return true;
  };

  const openEdit = (x: ExpenseRow) => {
    if (!x.editable) return setViewing(x);
    setDraft({ id: x.id, stage: x.stage, title: x.title, planned: x.planned, paid: x.paid, unit: x.unit as Draft["unit"], scope: scopeOf(x) });
  };

  const saveDraft = () => {
    if (!draft) return;
    const d = draft;
    if (!d.title.trim()) return void toast.error("Nomini yozing");
    start(async () => {
      try {
        if (d.id) {
          const patch: ExpensePatch = { title: d.title, planned: d.planned, paid: d.paid, unit: d.unit, scope: d.scope };
          await updateExpense(d.id, patch);
          setItems((prev) =>
            prev.map((x) =>
              x.id === d.id
                ? { ...x, title: d.title, planned: d.planned, paid: d.paid, unit: d.unit, visibility: d.scope, payer: d.scope === "SHARED" ? "UMUMIY" : mySide }
                : x,
            ),
          );
        } else {
          const r = await addExpense(weddingId, d.stage, d.title, d.scope);
          await updateExpense(r.id, { planned: d.planned, paid: d.paid, unit: d.unit });
          setItems((prev) => [
            ...prev,
            { id: r.id, stage: d.stage, title: d.title, unit: d.unit, planned: d.planned, paid: d.paid, payer: r.payer, visibility: r.visibility, isDone: false, note: null, dueDate: null, vendor: null, editable: true },
          ]);
        }
        setDraft(null);
        toast.success("Saqlandi");
      } catch {
        toast.error("Saqlanmadi");
      }
    });
  };

  const remove = () => {
    if (!draft?.id || !confirm("Bu xarajat o‘chirilsinmi?")) return;
    const id = draft.id;
    setItems((p) => p.filter((x) => x.id !== id));
    setDraft(null);
    start(() => deleteExpense(id));
  };

  const exportCsv = () => {
    const rows = [["Bosqich", "Xarajat", "Narx", "Birlik", "Jami", "To‘langan", "Qoldiq"]];
    for (const s of STAGES)
      for (const x of mine.filter((i) => i.stage === s.id)) {
        const t = expenseTotal(x, guests);
        rows.push([s.title, x.title, String(x.planned), x.unit === "PER_PERSON" ? `kishi boshiga × ${guests}` : "", String(t), String(x.paid), String(Math.max(0, t - x.paid))]);
      }
    rows.push([], ["", "JAMI", "", "", String(planned), String(paid), String(Math.max(0, planned - paid))]);
    const csv = "﻿" + rows.map((r) => r.map((c) => `"${String(c ?? "").replace(/"/g, '""')}"`).join(";")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    a.download = `${title} — xarajatlar.csv`;
    a.click();
  };

  const pct = planned ? Math.min(100, (paid / planned) * 100) : 0;
  const filters: [Filter, string][] = [
    ["ALL", "Hammasi"],
    ["UNPAID", "To‘lanmagan"],
    ["PRIVATE", "Shaxsiy"],
    ...(otherShare === "FULL" ? ([["OTHER", SIDE_NAME[other]]] as [Filter, string][]) : []),
  ];

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-5">
      {/* Summary */}
      <Card className="overflow-hidden">
        <div className="p-5 sm:p-6">
          <div className="text-[13px] font-semibold text-muted">Jami xarajat</div>
          <div className="mt-1 text-[34px] font-extrabold leading-none tracking-tight tnum sm:text-[40px]">
            {formatNumber(planned)} <span className="text-[16px] font-semibold text-muted">so‘m</span>
          </div>
          <div className="mt-4 h-3 overflow-hidden rounded-full bg-line-2">
            <div className="h-full rounded-full bg-ok transition-all" style={{ width: `${pct}%` }} />
          </div>
          <div className="mt-2.5 flex justify-between text-[14px]">
            <span className="font-semibold text-ok">To‘landi: {formatCompact(paid)}</span>
            <span className="font-semibold text-ink-2">Qoldi: {formatCompact(Math.max(0, planned - paid))}</span>
          </div>
          {budget > 0 && (
            <div className={cn("mt-3 rounded-xl px-3.5 py-2.5 text-[13.5px] font-semibold", left >= 0 ? "bg-ok-50 text-ok" : "bg-rose-50 text-rose")}>
              {left >= 0 ? `Byudjetdan ${formatCompact(left)} so‘m qoladi` : `Byudjetdan ${formatCompact(-left)} so‘m oshib ketdi`}
            </div>
          )}
        </div>
        <div className="grid grid-cols-2 border-t border-line">
          <button onClick={() => setSettings(true)} className="flex items-center gap-2.5 px-5 py-3.5 text-left transition hover:bg-paper">
            <Users className="size-5 text-gold" />
            <span>
              <span className="block text-[12px] text-muted">Mehmonlar</span>
              <span className="block text-[15px] font-bold tnum">{guests} kishi</span>
            </span>
          </button>
          <button onClick={() => setSettings(true)} className="flex items-center gap-2.5 border-l border-line px-5 py-3.5 text-left transition hover:bg-paper">
            <Wallet className="size-5 text-gold" />
            <span>
              <span className="block text-[12px] text-muted">Byudjet</span>
              <span className="block text-[15px] font-bold tnum">{budget ? `${formatCompact(budget)} so‘m` : "Kiritish"}</span>
            </span>
          </button>
        </div>
        <div className="flex items-center gap-2 border-t border-line bg-paper/60 px-5 py-2.5 text-[12.5px] text-muted">
          {otherShare === "HIDDEN" ? <EyeOff className="size-3.5" /> : <Handshake className="size-3.5 text-ok" />}
          {SIDE_NAME[other]}: {otherShare === "HIDDEN" ? "ko‘rsatilmagan" : <b className="text-ink tnum">{formatSum(otherTotal ?? 0)}</b>}
        </div>
      </Card>

      {/* Filters */}
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0">
        {filters.map(([id, label]) => (
          <button
            key={id}
            onClick={() => setFilter(id)}
            className={cn("h-10 shrink-0 rounded-full px-4 text-[14px] font-semibold transition", filter === id ? "bg-ink text-white" : "bg-surface text-ink-2 ring-1 ring-line")}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Stages */}
      {STAGES.map((s, si) => {
        const rows = items.filter((x) => x.stage === s.id && visible(x));
        if (!rows.length && filter !== "ALL") return null;
        const total = rows.reduce((a, x) => a + expenseTotal(x, guests), 0);
        return (
          <section key={s.id}>
            <div className="mb-2 flex items-center gap-2.5 px-1">
              <span className="grid size-7 place-items-center rounded-lg text-[13px] font-bold text-white" style={{ background: STAGE_COLORS[si] }}>{s.id}</span>
              <h3 className="flex-1 text-[16px] font-bold">{s.title}</h3>
              <span className="text-[14px] font-bold text-muted tnum">{formatCompact(total)}</span>
            </div>
            <Card className="divide-y divide-line-2 overflow-hidden">
              {rows.map((x) => (
                <Row key={x.id} x={x} guests={guests} other={isOther(x) ? SIDE_NAME[other] : null} onClick={() => openEdit(x)} />
              ))}
              {canEdit && filter !== "OTHER" && (
                <button
                  onClick={() => setDraft({ id: null, stage: s.id, title: "", planned: 0, paid: 0, unit: "FIXED", scope: "SIDE" })}
                  className="flex w-full items-center gap-3 px-4 py-3.5 text-left text-[14.5px] font-semibold text-brand transition hover:bg-brand-50/50"
                >
                  <span className="grid size-8 place-items-center rounded-full bg-brand-50"><Plus className="size-4" /></span>
                  Xarajat qo‘shish
                </button>
              )}
            </Card>
          </section>
        );
      })}

      <div className="flex justify-center gap-2 pb-2 print:hidden">
        <Button variant="ghost" size="sm" onClick={exportCsv}><Download /> Excel</Button>
        <Button variant="ghost" size="sm" onClick={() => window.print()}><Printer /> Chop etish</Button>
      </div>

      {/* Edit sheet */}
      <Sheet
        open={!!draft}
        onClose={() => setDraft(null)}
        title={draft?.id ? "Xarajatni tahrirlash" : "Yangi xarajat"}
        footer={
          <div className="flex gap-2">
            {draft?.id && (
              <Button variant="secondary" size="lg" onClick={remove} className="px-4 text-rose" aria-label="O‘chirish">
                <Trash2 />
              </Button>
            )}
            <Button size="lg" className="flex-1" onClick={saveDraft} disabled={pending}>
              <Check /> Saqlash
            </Button>
          </div>
        }
      >
        {draft && (
          <div className="flex flex-col gap-4">
            <Field label="Nomi">
              <Input value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} placeholder="Masalan: Kelin uchun tufli" autoFocus={!draft.id} className="h-12 text-[16px]" />
            </Field>
            <div>
              <div className="mb-1.5 text-[13px] font-semibold text-ink-2">Narxi</div>
              <div className="mb-2 grid grid-cols-2 gap-1 rounded-xl bg-line-2 p-1">
                {(
                  [
                    ["FIXED", "Umumiy summa"],
                    ["PER_PERSON", "Kishi boshiga"],
                  ] as const
                ).map(([u, l]) => (
                  <button key={u} type="button" onClick={() => setDraft({ ...draft, unit: u })} className={cn("h-10 rounded-lg text-[14px] font-bold transition", draft.unit === u ? "bg-surface shadow-soft" : "text-muted")}>
                    {l}
                  </button>
                ))}
              </div>
              <MoneyField value={draft.planned} onChange={(v) => setDraft({ ...draft, planned: v })} />
              {draft.unit === "PER_PERSON" && (
                <div className="mt-2 text-[13.5px] text-muted">
                  {guests} kishi × {formatNumber(draft.planned)} = <b className="text-ink tnum">{formatNumber(draft.planned * guests)} so‘m</b>
                </div>
              )}
            </div>
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-[13px] font-semibold text-ink-2">To‘langan</span>
                <button type="button" onClick={() => setDraft({ ...draft, paid: draft.unit === "PER_PERSON" ? draft.planned * guests : draft.planned })} className="text-[13px] font-bold text-ok">
                  To‘liq to‘landi
                </button>
              </div>
              <MoneyField value={draft.paid} onChange={(v) => setDraft({ ...draft, paid: v })} />
            </div>
            <div>
              <div className="mb-1.5 text-[13px] font-semibold text-ink-2">Kim ko‘radi?</div>
              <ScopePicker value={draft.scope} onChange={(v) => setDraft({ ...draft, scope: v })} size="md" />
              <p className="mt-1.5 text-[12.5px] text-muted">
                {draft.scope === "PRIVATE" ? "Faqat siz ko‘rasiz." : draft.scope === "SHARED" ? "Ikkala tomon ham ko‘radi." : `Faqat ${SIDE_NAME[mySide].toLowerCase()} ko‘radi.`}
              </p>
            </div>
          </div>
        )}
      </Sheet>

      {/* Read-only sheet */}
      <Sheet open={!!viewing} onClose={() => setViewing(null)} title={viewing?.title}>
        {viewing && (
          <div className="flex flex-col gap-3 pb-4 text-[15px]">
            <InfoRow label="Jami" value={formatSum(expenseTotal(viewing, guests))} />
            <InfoRow label="To‘langan" value={formatSum(viewing.paid)} />
            <p className="rounded-xl bg-paper p-3 text-[13px] text-muted">{isOther(viewing) ? `${SIDE_NAME[other]} xarajati — faqat ko‘rish mumkin.` : "Sizda bu xarajatni o‘zgartirish huquqi yo‘q."}</p>
          </div>
        )}
      </Sheet>

      {/* Guests & budget sheet */}
      <Sheet
        open={settings}
        onClose={() => setSettings(false)}
        title="Mehmonlar va byudjet"
        footer={
          <Button size="lg" className="w-full" onClick={() => {
            start(async () => {
              try {
                await updateWedding(weddingId, { ...(canEditGuests ? { guestCount: guests } : {}), ...(canEditBudget ? { budget } : {}) });
                setSettings(false);
                toast.success("Saqlandi");
                router.refresh();
              } catch {
                toast.error("Ruxsat yo‘q");
              }
            });
          }} disabled={pending || (!canEditGuests && !canEditBudget)}>
            <Check /> Saqlash
          </Button>
        }
      >
        <div className="flex flex-col gap-5 pb-2">
          <div>
            <div className="mb-2 text-[13px] font-semibold text-ink-2">Mehmonlar soni</div>
            <div className="flex items-center gap-2">
              <Step onClick={() => setGuests(Math.max(0, guests - 50))} disabled={!canEditGuests}>−50</Step>
              <Input type="number" value={guests} disabled={!canEditGuests} onChange={(e) => setGuests(Number(e.target.value) || 0)} className="h-12 text-center text-[20px] font-bold tnum" />
              <Step onClick={() => setGuests(guests + 50)} disabled={!canEditGuests}>+50</Step>
            </div>
            {!canEditGuests && <p className="mt-1.5 text-[12.5px] text-muted">Faqat to‘y egasi va tomon boshliqlari o‘zgartiradi.</p>}
          </div>
          <div>
            <div className="mb-2 text-[13px] font-semibold text-ink-2">{SIDE_NAME[mySide]} byudjeti</div>
            <MoneyField value={budget} onChange={setBudget} disabled={!canEditBudget} />
          </div>
        </div>
      </Sheet>
    </div>
  );
}

function Row({ x, guests, other, onClick }: { x: ExpenseRow; guests: number; other: string | null; onClick: () => void }) {
  const total = expenseTotal(x, guests);
  const rest = total - x.paid;
  const full = total > 0 && rest <= 0;
  const part = x.paid > 0 && !full;
  const scope = scopeOf(x);
  return (
    <button onClick={onClick} className={cn("flex w-full items-center gap-3 px-4 py-3.5 text-left transition active:bg-paper hover:bg-paper/60", other && "bg-paper/50")}>
      <span
        className={cn(
          "grid size-8 shrink-0 place-items-center rounded-full border-2",
          full ? "border-ok bg-ok text-white" : part ? "border-gold bg-gold-50 text-gold-600" : "border-line text-transparent",
        )}
      >
        {full ? <Check className="size-4" strokeWidth={3} /> : part ? <span className="text-[10px] font-extrabold">½</span> : null}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[15px] font-semibold">{x.title}</span>
        <span className="mt-0.5 flex items-center gap-1.5 truncate text-[12.5px] text-muted">
          {scope === "PRIVATE" && <Lock className="size-3 shrink-0 text-gold-600" />}
          {scope === "SHARED" && <Handshake className="size-3 shrink-0 text-ok" />}
          {x.vendor && <Store className="size-3 shrink-0 text-brand" />}
          {other ? other : x.unit === "PER_PERSON" ? `${guests} × ${formatNumber(x.planned)}` : scope === "SHARED" ? "Umumiy" : scope === "PRIVATE" ? "Shaxsiy" : x.vendor?.name ?? " "}
        </span>
      </span>
      <span className="shrink-0 text-right">
        <span className="block text-[15px] font-bold tnum">{formatNumber(total)}</span>
        <span className={cn("block text-[12px] font-semibold", full ? "text-ok" : part ? "text-gold-600" : "text-faint")}>
          {full ? "to‘landi" : part ? `qoldi ${formatCompact(rest)}` : total ? "to‘lanmagan" : "narx yo‘q"}
        </span>
      </span>
      {!other && x.editable && <Pencil className="size-4 shrink-0 text-faint" />}
    </button>
  );
}

function MoneyField({ value, onChange, disabled }: { value: number; onChange: (v: number) => void; disabled?: boolean }) {
  return (
    <div className="relative">
      <Input
        inputMode="numeric"
        disabled={disabled}
        value={value ? formatNumber(value) : ""}
        onChange={(e) => onChange(parseNumber(e.target.value))}
        placeholder="0"
        className="h-12 pr-14 text-[18px] font-bold tnum"
      />
      <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[14px] font-semibold text-muted">so‘m</span>
    </div>
  );
}

function Step({ children, onClick, disabled }: { children: React.ReactNode; onClick: () => void; disabled?: boolean }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} className="h-12 shrink-0 rounded-xl border border-line bg-surface px-4 text-[15px] font-bold text-ink-2 disabled:opacity-40">
      {children}
    </button>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between rounded-xl border border-line px-4 py-3">
      <span className="text-muted">{label}</span>
      <b className="tnum">{value}</b>
    </div>
  );
}
