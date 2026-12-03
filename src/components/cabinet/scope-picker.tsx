"use client";

import { Handshake, Lock, UsersRound } from "lucide-react";
import { cn } from "@/lib/utils";
import { SCOPES, type ScopeT } from "@/lib/wedding-data";
import { Badge } from "@/components/ui/card";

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
    <div className={cn("gap-1 rounded-xl bg-line-2 p-1", size === "md" ? "grid w-full grid-cols-3" : "inline-flex", disabled && "opacity-60")}>
      {SCOPES.map((s) => {
        const Icon = SCOPE_ICON[s.id];
        const active = value === s.id;
        return (
          <button
            key={s.id}
            type="button"
            disabled={disabled}
            aria-pressed={active}
            onClick={() => onChange(s.id)}
            title={`${s.label} — ${s.hint}`}
            className={cn(
              "flex min-w-0 items-center justify-center gap-1.5 rounded-lg font-semibold transition",
              size === "sm" ? "h-9 px-2.5 text-[13px]" : "h-10 px-2 text-sm",
              active ? "bg-surface text-ink shadow-soft" : "text-muted hover:text-ink",
            )}
          >
            <Icon className="size-4 shrink-0" />
            {(labels || size === "md") && <span className="truncate">{s.short}</span>}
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
    <Badge title={s.hint}>
      <Icon className="size-3.5" /> {s.short}
    </Badge>
  );
}
