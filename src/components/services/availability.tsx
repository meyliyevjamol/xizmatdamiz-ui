"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { MONTHS, cn } from "@/lib/utils";

const WD = ["Du", "Se", "Ch", "Pa", "Ju", "Sh", "Ya"];

/** Two-month availability view: busy days are struck through, the ring marks the selected wedding date. */
export function Availability({ busy, highlight }: { busy: string[]; highlight?: string | null }) {
  const set = new Set(busy);
  const now = new Date();
  const start = highlight ? new Date(`${highlight}T00:00:00Z`) : now;
  const [view, setView] = useState({ y: start.getUTCFullYear(), m: start.getUTCMonth() });
  const months = [0, 1].map((i) => {
    const d = new Date(Date.UTC(view.y, view.m + i, 1));
    return { y: d.getUTCFullYear(), m: d.getUTCMonth() };
  });
  const today = now.toISOString().slice(0, 10);
  const navCls = "grid size-9 place-items-center rounded-full border border-line text-ink-2 transition-colors hover:border-faint";

  return (
    <div>
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-muted">
          <span className="flex items-center gap-1.5">
            <span className="size-3 rounded bg-rose-50 ring-1 ring-inset ring-rose/30" /> band
          </span>
          {highlight && (
            <span className="flex items-center gap-1.5">
              <span className="size-3 rounded ring-2 ring-inset ring-brand" /> to‘y sanangiz
            </span>
          )}
        </div>
        <div className="flex shrink-0 gap-1.5">
          <button type="button" onClick={() => setView((v) => ({ y: v.m === 0 ? v.y - 1 : v.y, m: (v.m + 11) % 12 }))} className={navCls} aria-label="Oldingi oy">
            <ChevronLeft className="size-4" />
          </button>
          <button type="button" onClick={() => setView((v) => ({ y: v.m === 11 ? v.y + 1 : v.y, m: (v.m + 1) % 12 }))} className={navCls} aria-label="Keyingi oy">
            <ChevronRight className="size-4" />
          </button>
        </div>
      </div>
      <div className="grid gap-x-10 gap-y-6 sm:grid-cols-2">
        {months.map(({ y, m }) => {
          const first = (new Date(Date.UTC(y, m, 1)).getUTCDay() + 6) % 7;
          const days = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
          return (
            <div key={`${y}-${m}`}>
              <div className="mb-2 text-sm font-semibold capitalize">
                {MONTHS[m]} {y}
              </div>
              <div className="grid grid-cols-7 gap-1 text-center">
                {WD.map((d) => (
                  <span key={d} className="pb-1 text-xs text-faint">
                    {d}
                  </span>
                ))}
                {Array.from({ length: first }).map((_, i) => (
                  <span key={`e${i}`} />
                ))}
                {Array.from({ length: days }, (_, i) => {
                  const iso = `${y}-${String(m + 1).padStart(2, "0")}-${String(i + 1).padStart(2, "0")}`;
                  const past = iso < today;
                  const isBusy = set.has(iso);
                  const hl = iso === highlight;
                  return (
                    <span
                      key={iso}
                      title={isBusy ? "Band" : undefined}
                      className={cn(
                        "grid h-9 place-items-center rounded-lg text-sm tnum",
                        past ? "text-faint/60" : isBusy ? "bg-rose-50 text-rose line-through" : "font-medium text-ink",
                        hl && "ring-2 ring-inset ring-brand",
                      )}
                    >
                      {i + 1}
                    </span>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
