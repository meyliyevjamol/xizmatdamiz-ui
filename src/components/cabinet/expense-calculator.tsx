"use client";

import { useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Check, ChevronRight, Circle, CircleCheck, CircleDashed, Download, EyeOff, Handshake, Lock, Plus, Printer, Store, Trash2, Users, Wallet, type LucideIcon } from "lucide-react";
import { toast } from "sonner";
import { addExpense, deleteExpense, updateExpense, updateWedding, type ExpensePatch } from "@/app/actions/wedding";
import type { ExpenseRow } from "@/lib/queries";
import { cn, formatCompact, formatNumber, formatSum, parseNumber } from "@/lib/utils";
import { STAGES, expenseTotal, scopeOf, type ScopeT } from "@/lib/wedding-data";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Field, Input, Segmented } from "@/components/ui/field";
import { Sheet } from "@/components/ui/sheet";
import { ScopePicker } from "./scope-picker";

type Side = "KUYOV" | "KELIN";
type Filter = "ALL" | "UNPAID" | "PRIVATE" | "OTHER";
const SIDE_NAME: Record<Side, string> = { KUYOV: "Kuyov tomoni", KELIN: "Kelin tomoni" };
const UNITS = [
  { id: "FIXED", label: "Umumiy summa" },
  { id: "PER_PERSON", label: "Kishi boshiga" },
] as const;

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
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start lg:gap-6">
      {/* Summary: on top on phones, a sticky side column on desktop */}
      <aside className="lg:sticky lg:top-24 lg:col-start-2 lg:row-start-1">
        <Card className="overflow-hidden">
          <div className="p-5">
            <div className="text-[13px] font-medium text-muted">Jami xarajat</div>
            <div className="mt-1 text-3xl font-bold tracking-tight tnum">
              {formatNumber(planned)} <span className="text-base font-medium tracking-normal text-muted">so‘m</span>
            </div>
            <div className="mt-4 h-2 overflow-hidden rounded-full bg-line-2">
              <div className="h-full rounded-full bg-ok transition-all" style={{ width: `${pct}%` }} />
            </div>
            <dl className="mt-3 flex justify-between gap-4 text-sm">
              <div>
                <dt className="text-[13px] text-muted">To‘landi</dt>
                <dd className="font-semibold text-ok tnum">{formatCompact(paid)}</dd>
              </div>
              <div className="text-right">
                <dt className="text-[13px] text-muted">Qoldi</dt>
                <dd className="font-semibold tnum">{formatCompact(Math.max(0, planned - paid))}</dd>
              </div>
            </dl>
            {budget > 0 && (
              <div className={cn("mt-4 rounded-xl px-3.5 py-2.5 text-sm font-medium", left >= 0 ? "bg-ok-50 text-ok" : "bg-rose-50 text-rose")}>
                {left >= 0 ? `Byudjetdan ${formatCompact(left)} so‘m qoladi` : `Byudjetdan ${formatCompact(-left)} so‘m oshib ketdi`}
              </div>
            )}
          </div>
          <div className="divide-y divide-line-2 border-t border-line">
            <SummaryRow icon={Users} label="Mehmonlar" onClick={() => setSettings(true)}>
              {guests} kishi
            </SummaryRow>
            <SummaryRow icon={Wallet} label="Byudjet" onClick={() => setSettings(true)}>
              {budget ? `${formatCompact(budget)} so‘m` : <span className="text-brand">Kiritish</span>}
            </SummaryRow>
            <div className="flex items-center gap-3 px-5 py-3.5 text-sm">
              {otherShare === "HIDDEN" ? <EyeOff className="size-[18px] shrink-0 text-muted" /> : <Handshake className="size-[18px] shrink-0 text-muted" />}
              <span className="flex-1 text-ink-2">{SIDE_NAME[other]}</span>
              {otherShare === "HIDDEN" ? <span className="text-muted">ko‘rsatilmagan</span> : <span className="font-semibold tnum">{formatSum(otherTotal ?? 0)}</span>}
            </div>
          </div>
        </Card>
      </aside>

      <div className="flex min-w-0 flex-col gap-5 lg:col-start-1 lg:row-start-1">
        {/* Filters */}
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 no-scrollbar sm:mx-0 sm:flex-wrap sm:px-0">
          {filters.map(([id, label]) => (
            <button
              key={id}
              onClick={() => setFilter(id)}
              aria-pressed={filter === id}
              className={cn(
                "h-10 shrink-0 rounded-full border px-4 text-sm font-medium transition-colors",
                filter === id ? "border-ink bg-ink text-white" : "border-line bg-surface text-ink-2 hover:border-faint",
              )}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Stages */}
        {STAGES.map((s) => {
          const rows = items.filter((x) => x.stage === s.id && visible(x));
          if (!rows.length && filter !== "ALL") return null;
          const total = rows.reduce((a, x) => a + expenseTotal(x, guests), 0);
          const canAdd = canEdit && filter !== "OTHER";
          return (
            <section key={s.id}>
              <div className="mb-2.5 flex items-baseline gap-3 px-1">
                <h3 className="min-w-0 flex-1 text-base font-semibold tracking-tight">
                  <span className="mr-1.5 text-muted tnum">{s.id}.</span>
                  {s.title}
                </h3>
                <span className="shrink-0 text-sm font-semibold text-ink-2 tnum">{formatCompact(total)}</span>
              </div>
              <Card className="divide-y divide-line-2 overflow-hidden">
                {rows.length > 0 && (
                  <div className="hidden items-center gap-3 px-5 py-2.5 text-[13px] font-medium text-muted md:flex">
                    <span className="w-5 shrink-0" />
                    <span className="min-w-0 flex-1">Xarajat</span>
                    <span className="w-28 shrink-0 text-right">To‘langan</span>
                    <span className="w-32 shrink-0 text-right">Jami</span>
                    <span className="w-4 shrink-0" />
                  </div>
                )}
                {rows.map((x) => (
                  <Row key={x.id} x={x} guests={guests} other={isOther(x) ? SIDE_NAME[other] : null} onClick={() => openEdit(x)} />
                ))}
                {canAdd && (
                  <button
                    onClick={() => setDraft({ id: null, stage: s.id, title: "", planned: 0, paid: 0, unit: "FIXED", scope: "SIDE" })}
                    className="flex w-full items-center gap-3 px-4 py-3.5 text-left text-sm font-semibold text-brand transition-colors hover:bg-paper sm:px-5"
                  >
                    <Plus className="size-5 shrink-0" />
                    Xarajat qo‘shish
                  </button>
                )}
                {!rows.length && !canAdd && <div className="px-4 py-3.5 text-sm text-muted sm:px-5">Xarajat yo‘q</div>}
              </Card>
            </section>
          );
        })}

        <div className="flex flex-wrap gap-1 print:hidden">
          <Button variant="ghost" size="sm" className="h-10 sm:h-9" onClick={exportCsv}><Download /> Excel</Button>
          <Button variant="ghost" size="sm" className="h-10 sm:h-9" onClick={() => window.print()}><Printer /> Chop etish</Button>
        </div>
      </div>

      {/* Edit sheet */}
      <Sheet
        open={!!draft}
        onClose={() => setDraft(null)}
        title={draft?.id ? "Xarajatni tahrirlash" : "Yangi xarajat"}
        footer={
          <div className="flex gap-2">
            {draft?.id && (
              <Button variant="danger" size="lg" onClick={remove} className="px-4" aria-label="O‘chirish">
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
          <div className="flex flex-col gap-5 pb-2">
            <Field label="Nomi">
              <Input value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} placeholder="Masalan: Kelin uchun tufli" autoFocus={!draft.id} />
            </Field>
            <Group label="Narxi">
              <Segmented label="Narxi" value={draft.unit} onChange={(u) => setDraft({ ...draft, unit: u })} options={UNITS} className="mb-2" />
              <MoneyField value={draft.planned} onChange={(v) => setDraft({ ...draft, planned: v })} />
              {draft.unit === "PER_PERSON" && (
                <p className="mt-2 text-[13px] text-muted tnum">
                  {guests} kishi × {formatNumber(draft.planned)} = <span className="font-semibold text-ink">{formatNumber(draft.planned * guests)} so‘m</span>
                </p>
              )}
            </Group>
            <Group
              label="To‘langan"
              action={
                <button
                  type="button"
                  onClick={() => setDraft({ ...draft, paid: draft.unit === "PER_PERSON" ? draft.planned * guests : draft.planned })}
                  className="-my-2.5 -mr-1 inline-flex h-10 items-center px-1 text-[13px] font-semibold text-brand hover:underline"
                >
                  To‘liq to‘landi
                </button>
              }
            >
              <MoneyField value={draft.paid} onChange={(v) => setDraft({ ...draft, paid: v })} />
            </Group>
            <Group label="Kim ko‘radi?">
              <ScopePicker value={draft.scope} onChange={(v) => setDraft({ ...draft, scope: v })} size="md" />
              <p className="mt-1.5 text-[13px] leading-snug text-muted">
                {draft.scope === "PRIVATE" ? "Faqat siz ko‘rasiz." : draft.scope === "SHARED" ? "Ikkala tomon ham ko‘radi." : `Faqat ${SIDE_NAME[mySide].toLowerCase()} ko‘radi.`}
              </p>
            </Group>
          </div>
        )}
      </Sheet>

      {/* Read-only sheet */}
      <Sheet open={!!viewing} onClose={() => setViewing(null)} title={viewing?.title}>
        {viewing && (
          <div className="flex flex-col gap-3 pb-4">
            <dl className="divide-y divide-line-2 rounded-xl border border-line">
              <InfoRow label="Jami" value={formatSum(expenseTotal(viewing, guests))} />
              <InfoRow label="To‘langan" value={formatSum(viewing.paid)} />
            </dl>
            <p className="text-[13px] leading-relaxed text-muted">{isOther(viewing) ? `${SIDE_NAME[other]} xarajati — faqat ko‘rish mumkin.` : "Sizda bu xarajatni o‘zgartirish huquqi yo‘q."}</p>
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
          <Group label="Mehmonlar soni">
            <div className="flex items-center gap-2">
              <Step onClick={() => setGuests(Math.max(0, guests - 50))} disabled={!canEditGuests}>−50</Step>
              <Input type="number" aria-label="Mehmonlar soni" value={guests} disabled={!canEditGuests} onChange={(e) => setGuests(Number(e.target.value) || 0)} className="h-12 text-center text-xl font-semibold tnum sm:text-xl" />
              <Step onClick={() => setGuests(guests + 50)} disabled={!canEditGuests}>+50</Step>
            </div>
            {!canEditGuests && <p className="mt-1.5 text-[13px] leading-snug text-muted">Faqat to‘y egasi va tomon boshliqlari o‘zgartiradi.</p>}
          </Group>
          <Group label={`${SIDE_NAME[mySide]} byudjeti`}>
            <MoneyField value={budget} onChange={setBudget} disabled={!canEditBudget} />
          </Group>
        </div>
      </Sheet>
    </div>
  );
}

function SummaryRow({ icon: Icon, label, onClick, children }: { icon: LucideIcon; label: string; onClick: () => void; children: ReactNode }) {
  return (
    <button onClick={onClick} className="flex w-full items-center gap-3 px-5 py-3.5 text-left text-sm transition-colors hover:bg-paper">
      <Icon className="size-[18px] shrink-0 text-muted" />
      <span className="flex-1 text-ink-2">{label}</span>
      <span className="font-semibold tnum">{children}</span>
      <ChevronRight className="size-4 shrink-0 text-faint" />
    </button>
  );
}

function Row({ x, guests, other, onClick }: { x: ExpenseRow; guests: number; other: string | null; onClick: () => void }) {
  const total = expenseTotal(x, guests);
  const rest = total - x.paid;
  const full = total > 0 && rest <= 0;
  const part = x.paid > 0 && !full;
  const scope = scopeOf(x);
  const meta = other ? other : x.unit === "PER_PERSON" ? `${guests} × ${formatNumber(x.planned)}` : scope === "SHARED" ? "Umumiy" : scope === "PRIVATE" ? "Shaxsiy" : x.vendor?.name ?? "";
  return (
    <button onClick={onClick} className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-paper sm:px-5">
      {full ? (
        <CircleCheck className="size-5 shrink-0 text-ok" />
      ) : part ? (
        <CircleDashed className="size-5 shrink-0 text-warn" />
      ) : (
        <Circle className="size-5 shrink-0 text-line" />
      )}
      <span className="min-w-0 flex-1">
        <span className="line-clamp-2 text-[15px] font-medium leading-snug md:line-clamp-1">{x.title}</span>
        {meta && (
          <span className="mt-0.5 flex items-center gap-1.5 text-[13px] text-muted">
            {scope === "PRIVATE" && <Lock className="size-3.5 shrink-0" />}
            {scope === "SHARED" && <Handshake className="size-3.5 shrink-0" />}
            {x.vendor && <Store className="size-3.5 shrink-0" />}
            <span className="truncate tnum">{meta}</span>
          </span>
        )}
      </span>
      <span className="hidden w-28 shrink-0 text-right text-sm text-ink-2 tnum md:block">{x.paid ? formatNumber(x.paid) : "—"}</span>
      <span className="shrink-0 text-right md:w-32">
        <span className="block text-[15px] font-semibold tnum">{formatNumber(total)}</span>
        <span className={cn("block text-xs font-medium", full ? "text-ok" : part ? "text-warn" : "text-faint")}>
          {full ? "to‘landi" : part ? `qoldi ${formatCompact(rest)}` : total ? "to‘lanmagan" : "narx yo‘q"}
        </span>
      </span>
      <ChevronRight className="hidden size-4 shrink-0 text-faint sm:block" />
    </button>
  );
}

/** A labelled block for controls that are not a single input (so no <label> wrapper). */
function Group({ label, action, children }: { label: string; action?: ReactNode; children: ReactNode }) {
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between gap-3">
        <span className="text-[13px] font-medium text-ink-2">{label}</span>
        {action}
      </div>
      {children}
    </div>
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
        className="h-12 pr-16 text-lg font-semibold tnum sm:text-lg"
      />
      <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-sm font-medium text-muted">so‘m</span>
    </div>
  );
}

function Step({ children, onClick, disabled }: { children: ReactNode; onClick: () => void; disabled?: boolean }) {
  return (
    <Button type="button" variant="secondary" size="lg" onClick={onClick} disabled={disabled} className="shrink-0 px-4 tnum">
      {children}
    </Button>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 px-4 py-3 text-[15px]">
      <dt className="text-muted">{label}</dt>
      <dd className="font-semibold tnum">{value}</dd>
    </div>
  );
}
