"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { MONTHS, cn } from "@/lib/utils";

const WD = ["Du", "Se", "Ch", "Pa", "Ju", "Sh", "Ya"];

/** Two-month availability view: busy days are struck through, highlight = selected wedding date. */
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

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <button onClick={() => setView((v) => ({ y: v.m === 0 ? v.y - 1 : v.y, m: (v.m + 11) % 12 }))} className="grid size-8 place-items-center rounded-lg text-muted hover:bg-line-2" aria-label="Oldingi">
          <ChevronLeft className="size-4" />
        </button>
        <div className="flex items-center gap-4 text-[12px] text-muted">
          <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-ok-50 ring-1 ring-ok/30" /> bo‘sh</span>
          <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-rose-50 ring-1 ring-rose/30" /> band</span>
        </div>
        <button onClick={() => setView((v) => ({ y: v.m === 11 ? v.y + 1 : v.y, m: (v.m + 1) % 12 }))} className="grid size-8 place-items-center rounded-lg text-muted hover:bg-line-2" aria-label="Keyingi">
          <ChevronRight className="size-4" />
        </button>
      </div>
      <div className="grid gap-6 sm:grid-cols-2">
        {months.map(({ y, m }) => {
          const first = (new Date(Date.UTC(y, m, 1)).getUTCDay() + 6) % 7;
          const days = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
          return (
            <div key={`${y}-${m}`}>
              <div className="mb-2 text-center text-[13.5px] font-bold capitalize">{MONTHS[m]} {y}</div>
              <div className="grid grid-cols-7 gap-1 text-center">
                {WD.map((d) => (
                  <span key={d} className="pb-1 text-[10.5px] font-bold uppercase text-faint">{d}</span>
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
                      className={cn(
                        "grid h-8 place-items-center rounded-md text-[12.5px] font-semibold tnum",
                        past ? "text-faint/50" : isBusy ? "bg-rose-50 text-rose line-through decoration-rose/60" : "bg-ok-50/70 text-ok",
                        hl && "ring-2 ring-gold ring-offset-1",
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
