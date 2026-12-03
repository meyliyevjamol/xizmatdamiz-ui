"use client";

import { Handshake, Lock, UsersRound } from "lucide-react";
import { cn } from "@/lib/utils";
import { SCOPES, type ScopeT } from "@/lib/wedding-data";

export const SCOPE_ICON = { PRIVATE: Lock, SIDE: UsersRound, SHARED: Handshake } as const;

/** 3-way visibility switch: Shaxsiy / O‘z tomonim / Umumiy. */
export function ScopePicker({
  value,
  onChange,
  size = "sm",
  disabled,
  labels,
}: {
  value: ScopeT;
  onChange: (v: ScopeT) => void;
  size?: "sm" | "md";
  disabled?: boolean;
  labels?: boolean;
}) {
  return (
    <div className={cn(size === "md" ? "grid w-full grid-cols-3 rounded-xl bg-line-2 p-1" : "inline-flex rounded-lg bg-line-2 p-0.5", disabled && "opacity-60")}>
      {SCOPES.map((s) => {
        const Icon = SCOPE_ICON[s.id];
        const active = value === s.id;
        return (
          <button
            key={s.id}
            type="button"
            disabled={disabled}
            onClick={() => onChange(s.id)}
            title={`${s.label} — ${s.hint}`}
            className={cn(
              "flex items-center justify-center gap-1.5 rounded-md font-bold transition",
              size === "sm" ? "h-7 px-2 text-[11px]" : "h-10 px-2 text-[13.5px]",
              active
                ? cn("bg-surface shadow-soft", s.id === "PRIVATE" ? "text-gold-600" : s.id === "SHARED" ? "text-ok" : "text-brand")
                : "text-muted hover:text-ink",
            )}
          >
            <Icon className={size === "sm" ? "size-3.5" : "size-4"} />
            {(labels || size === "md") && <span>{s.short}</span>}
          </button>
        );
      })}
    </div>
  );
}

export function ScopeBadge({ scope }: { scope: ScopeT }) {
  const s = SCOPES.find((x) => x.id === scope)!;
  const Icon = SCOPE_ICON[scope];
  return (
    <span
      title={s.hint}
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold ring-1 ring-inset",
        scope === "PRIVATE" ? "bg-gold-50 text-gold-600 ring-gold-100" : scope === "SHARED" ? "bg-ok-50 text-ok ring-ok/15" : "bg-brand-50 text-brand ring-brand-100",
      )}
    >
      <Icon className="size-3" /> {s.short}
    </span>
  );
}
