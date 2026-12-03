"use client";

import { useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, X } from "lucide-react";
import { MONTHS, WEEKDAYS, cn } from "@/lib/utils";
import { inputClass } from "./field";
import { Popover } from "./popover";

const WD = ["Du", "Se", "Ch", "Pa", "Ju", "Sh", "Ya"];

function parse(v: string | null | undefined) {
  if (!v) return null;
  const [y, m, d] = v.slice(0, 10).split("-").map(Number);
  return y && m && d ? { y, m: m - 1, d } : null;
}
const iso = (y: number, m: number, d: number) => `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;

export function formatPretty(v: string | null | undefined, withWeekday = true) {
  const p = parse(v);
  if (!p) return "";
  const wd = WEEKDAYS[new Date(Date.UTC(p.y, p.m, p.d)).getUTCDay()];
  return `${p.d} ${MONTHS[p.m]} ${p.y}${withWeekday ? `, ${wd}` : ""}`;
}

/**
 * Uzbek calendar date picker. Value is "YYYY-MM-DD" or "".
 * `name` renders a hidden input so it works inside plain <form action>.
 */
export function DatePicker({
  value,
  onChange,
  name,
  placeholder = "Sanani tanlang",
  busy,
  minToday,
  className,
  compact,
  inline,
}: {
  value: string | null | undefined;
  onChange?: (v: string) => void;
  name?: string;
  placeholder?: string;
  /** dates shown as unavailable (YYYY-MM-DD) */
  busy?: Set<string>;
  minToday?: boolean;
  className?: string;
  compact?: boolean;
  inline?: boolean;
}) {
  const [internal, setInternal] = useState(value ?? "");
  const current = onChange ? (value ?? "") : internal;
  const sel = parse(current);
  const now = new Date();
  const todayIso = iso(now.getFullYear(), now.getMonth(), now.getDate());
  const [open, setOpen] = useState(false);
  const [view, setView] = useState(() => ({ y: sel?.y ?? now.getFullYear(), m: sel?.m ?? now.getMonth() }));
  const [mode, setMode] = useState<"days" | "months">("days");

  const set = (v: string) => {
    if (onChange) onChange(v);
    else setInternal(v);
  };

  const first = (new Date(Date.UTC(view.y, view.m, 1)).getUTCDay() + 6) % 7;
  const days = new Date(Date.UTC(view.y, view.m + 1, 0)).getUTCDate();
  const cells: (number | null)[] = [...Array(first).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
  // always 6 weeks, so the panel never changes height between months
  while (cells.length < 42) cells.push(null);

  const shift = (n: number) => setView((v) => {
    const d = new Date(Date.UTC(v.y, v.m + n, 1));
    return { y: d.getUTCFullYear(), m: d.getUTCMonth() };
  });

  return (
    <Popover
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (o) {
          setMode("days");
          if (sel) setView({ y: sel.y, m: sel.m });
        }
      }}
      className={className}
      inline={inline}
      panelClassName="w-[300px]"
      trigger={
        <>
          {name && <input type="hidden" name={name} value={current} />}
          <button
            type="button"
            onClick={() => setOpen(!open)}
            className={cn(
              inputClass,
              "flex items-center gap-2.5 text-left",
              compact && "h-9 rounded-lg px-2.5 text-[13px]",
              open && "border-brand shadow-ring",
            )}
          >
            <CalendarDays className={cn("shrink-0 text-gold", compact ? "size-3.5" : "size-[18px]")} />
            <span className={cn("min-w-0 flex-1 truncate", !current && "text-faint")}>
              {current ? formatPretty(current, !compact) : placeholder}
            </span>
            {current && (
              <span
                role="button"
                tabIndex={-1}
                aria-label="Tozalash"
                onClick={(e) => {
                  e.stopPropagation();
                  set("");
                }}
                className="grid size-5 place-items-center rounded-full text-faint hover:bg-line-2 hover:text-ink"
              >
                <X className="size-3.5" />
              </span>
            )}
          </button>
        </>
      }
    >
      <div className="mb-2 flex items-center justify-between">
        <button type="button" onClick={() => (mode === "days" ? shift(-1) : setView((v) => ({ ...v, y: v.y - 1 })))} className="grid size-8 place-items-center rounded-lg text-muted hover:bg-line-2 hover:text-ink" aria-label="Oldingi">
          <ChevronLeft className="size-4" />
        </button>
        <button type="button" onClick={() => setMode(mode === "days" ? "months" : "days")} className="rounded-lg px-3 py-1 text-[14px] font-bold capitalize hover:bg-line-2">
          {mode === "days" ? `${MONTHS[view.m]} ${view.y}` : view.y}
        </button>
        <button type="button" onClick={() => (mode === "days" ? shift(1) : setView((v) => ({ ...v, y: v.y + 1 })))} className="grid size-8 place-items-center rounded-lg text-muted hover:bg-line-2 hover:text-ink" aria-label="Keyingi">
          <ChevronRight className="size-4" />
        </button>
      </div>

      <div className="relative">
      {mode === "months" && (
        <div className="absolute inset-0 z-10 grid grid-cols-3 content-center gap-1.5 bg-surface">
          {MONTHS.map((mn, i) => (
            <button
              key={mn}
              type="button"
              onClick={() => {
                setView((v) => ({ ...v, m: i }));
                setMode("days");
              }}
              className={cn("h-10 rounded-lg text-[13px] font-semibold capitalize transition", view.m === i ? "bg-brand text-white" : "hover:bg-line-2")}
            >
              {mn.slice(0, 3)}
            </button>
          ))}
        </div>
      )}
        <div className={cn(mode === "months" && "invisible")} aria-hidden={mode === "months"}>
          <div className="grid grid-cols-7 text-center text-[11px] font-bold uppercase text-faint">
            {WD.map((d, i) => (
              <span key={d} className={cn("py-1.5", i >= 5 && "text-gold")}>{d}</span>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-0.5">
            {cells.map((d, i) => {
              if (!d) return <span key={i} className="h-9" />;
              const v = iso(view.y, view.m, d);
              const isSel = v === current;
              const isToday = v === todayIso;
              const isBusy = busy?.has(v);
              const disabled = (minToday && v < todayIso) || isBusy;
              return (
                <button
                  key={i}
                  type="button"
                  disabled={!!disabled}
                  onClick={() => {
                    set(v);
                    setOpen(false);
                  }}
                  title={isBusy ? "Band" : undefined}
                  className={cn(
                    "relative grid h-9 place-items-center rounded-lg text-[13.5px] font-semibold tnum transition",
                    isSel ? "bg-brand text-white shadow-[0_4px_10px_-4px_rgb(23_70_62/0.6)]" : "hover:bg-brand-50 hover:text-brand",
                    isToday && !isSel && "ring-1 ring-inset ring-gold text-gold-600",
                    disabled && "cursor-not-allowed text-faint/60 hover:bg-transparent hover:text-faint/60",
                    isBusy && "line-through decoration-rose/70",
                  )}
                >
                  {d}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="mt-2 flex items-center justify-between border-t border-line pt-2">
        <button
          type="button"
          onClick={() => {
            set(todayIso);
            setOpen(false);
          }}
          className="rounded-lg px-2.5 py-1.5 text-[12.5px] font-bold text-brand hover:bg-brand-50"
        >
          Bugun
        </button>
        {busy && busy.size > 0 && (
          <span className="flex items-center gap-1.5 text-[11.5px] text-muted">
            <span className="text-faint line-through decoration-rose">12</span> — band
          </span>
        )}
        <button type="button" onClick={() => setOpen(false)} className="rounded-lg px-2.5 py-1.5 text-[12.5px] font-semibold text-muted hover:bg-line-2">
          Yopish
        </button>
      </div>
    </Popover>
  );
}
