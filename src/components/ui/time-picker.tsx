"use client";

import { useEffect, useRef, useState } from "react";
import { Clock, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { inputClass } from "./field";
import { Popover } from "./popover";

const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, "0"));
const MINUTES = ["00", "05", "10", "15", "20", "25", "30", "35", "40", "45", "50", "55"];
const PRESETS = [
  { t: "06:00", l: "Nahorgi osh" },
  { t: "11:00", l: "Nikoh" },
  { t: "12:00", l: "Tushlik" },
  { t: "17:00", l: "Kechki" },
  { t: "18:00", l: "Bazm" },
  { t: "19:00", l: "Kechki" },
];

/** Time picker "HH:MM". Hours + minutes columns and quick presets. */
export function TimePicker({
  value,
  onChange,
  name,
  placeholder = "Vaqt",
  className,
  compact,
  inline,
}: {
  value: string | null | undefined;
  onChange?: (v: string) => void;
  name?: string;
  placeholder?: string;
  className?: string;
  compact?: boolean;
  inline?: boolean;
}) {
  const [internal, setInternal] = useState(value ?? "");
  const current = onChange ? (value ?? "") : internal;
  const [open, setOpen] = useState(false);
  const [h, m] = current ? current.split(":") : ["", ""];
  const hRef = useRef<HTMLDivElement>(null);

  const set = (v: string) => (onChange ? onChange(v) : setInternal(v));

  useEffect(() => {
    if (!open || !hRef.current) return;
    // scroll only the hours list — scrollIntoView would also scroll the page on phones
    const box = hRef.current;
    const el = box.querySelector<HTMLElement>(`[data-h="${h || "18"}"]`);
    if (el) box.scrollTop = el.offsetTop - box.clientHeight / 2 + el.offsetHeight / 2;
  }, [open, h]);

  return (
    <Popover
      open={open}
      onOpenChange={setOpen}
      className={className}
      inline={inline}
      panelClassName="w-[260px]"
      trigger={
        <>
          {name && <input type="hidden" name={name} value={current} />}
          <button
            type="button"
            onClick={() => setOpen(!open)}
            className={cn(inputClass, "flex items-center gap-2.5 text-left", compact && "h-9 rounded-lg px-2.5 text-[13px]", open && "border-brand shadow-ring")}
          >
            <Clock className={cn("shrink-0 text-gold", compact ? "size-3.5" : "size-[18px]")} />
            <span className={cn("flex-1 tnum", current ? "font-semibold" : "text-faint")}>{current || placeholder}</span>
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
      <div className="mb-2.5 flex flex-wrap gap-1">
        {PRESETS.map((p) => (
          <button
            key={p.t + p.l}
            type="button"
            onClick={() => {
              set(p.t);
              setOpen(false);
            }}
            className={cn(
              "rounded-full px-2.5 py-1 text-[11.5px] font-bold tnum transition",
              current === p.t ? "bg-brand text-white" : "bg-line-2 text-ink-2 hover:bg-brand-50 hover:text-brand",
            )}
          >
            {p.t}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div>
          <div className="mb-1 text-center text-[10.5px] font-bold uppercase tracking-wider text-faint">Soat</div>
          <div ref={hRef} className="relative h-48 overflow-y-auto overscroll-contain rounded-xl bg-paper p-1 [scrollbar-width:thin]">
            {HOURS.map((x) => (
              <button
                key={x}
                data-h={x}
                type="button"
                onClick={() => set(`${x}:${m || "00"}`)}
                className={cn("block h-8 w-full rounded-lg text-[14px] font-semibold tnum transition", x === h ? "bg-brand text-white" : "hover:bg-surface")}
              >
                {x}
              </button>
            ))}
          </div>
        </div>
        <div>
          <div className="mb-1 text-center text-[10.5px] font-bold uppercase tracking-wider text-faint">Daqiqa</div>
          <div className="grid h-48 grid-cols-3 content-center gap-1 rounded-xl bg-paper p-1">
            {MINUTES.map((x) => (
              <button
                key={x}
                type="button"
                onClick={() => {
                  set(`${h || "18"}:${x}`);
                  setOpen(false);
                }}
                className={cn("h-8 rounded-lg text-[13.5px] font-semibold tnum transition", x === m ? "bg-brand text-white" : "hover:bg-surface")}
              >
                {x}
              </button>
            ))}
          </div>
        </div>
      </div>
    </Popover>
  );
}
