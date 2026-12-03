"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Minimal popover: trigger + panel, closes on outside click / Escape. Flips up when there is no room below and slides sideways to stay on screen. */
export function Popover({
  trigger,
  children,
  open,
  onOpenChange,
  align = "start",
  className,
  panelClassName,
  inline,
}: {
  trigger: ReactNode;
  children: ReactNode;
  open: boolean;
  onOpenChange: (v: boolean) => void;
  align?: "start" | "end";
  className?: string;
  panelClassName?: string;
  /** render the panel in normal flow (inside scrolling sheets) */
  inline?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [up, setUp] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const [dx, setDx] = useState(0);

  // keep the panel inside the viewport horizontally (e.g. a picker in the right column on a phone)
  useLayoutEffect(() => {
    if (!open || inline || !panel.current) return;
    const r = panel.current.getBoundingClientRect();
    const vw = document.documentElement.clientWidth;
    const left = r.left - dx;
    const right = r.right - dx;
    let shift = 0;
    if (right > vw - 8) shift = vw - 8 - right;
    if (left + shift < 8) shift = 8 - left;
    if (shift !== dx) setDx(shift);
  }, [open, inline, up, dx]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent | TouchEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onOpenChange(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onOpenChange(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("touchstart", onDown);
    document.addEventListener("keydown", onKey);
    const r = ref.current?.getBoundingClientRect();
    // open upward when the panel would not fit below (phones: sticky bottom bars) and there is more room above
    const below = r ? window.innerHeight - r.bottom - 96 : 999;
    const flip = !!r && below < 380 && r.top > below;
    const t = setTimeout(() => setUp(flip), 0);
    return () => {
      clearTimeout(t);
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("touchstart", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, onOpenChange]);

  return (
    <div ref={ref} className={cn("relative", className)}>
      {trigger}
      {open && (
        <div
          ref={panel}
          className={cn(
            "z-[1000] rounded-2xl border border-line bg-surface p-3 shadow-[0_24px_60px_-20px_rgb(29_26_22/0.35)] animate-fade-up",
            inline ? "mt-2 w-full max-w-[340px]" : cn("absolute", up ? "bottom-full mb-2" : "top-full mt-2", align === "end" ? "right-0" : "left-0"),
            !inline && panelClassName,
          )}
          style={{ animationDuration: "0.18s", translate: inline || !dx ? undefined : `${dx}px 0`, maxWidth: inline ? undefined : "calc(100vw - 16px)" }}
        >
          {children}
        </div>
      )}
    </div>
  );
}
