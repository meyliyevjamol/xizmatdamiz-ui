"use client";

import { useState } from "react";
import { cn, formatNumber, parseNumber } from "@/lib/utils";

/** Number input with thousand separators; commits on blur / Enter. */
export function MoneyInput({
  value,
  onCommit,
  className,
  placeholder = "0",
  ariaLabel,
}: {
  value: number;
  onCommit: (v: number) => void;
  className?: string;
  placeholder?: string;
  ariaLabel?: string;
}) {
  const [text, setText] = useState(value ? formatNumber(value) : "");
  const [prev, setPrev] = useState(value);
  if (prev !== value) {
    setPrev(value);
    setText(value ? formatNumber(value) : "");
  }

  const commit = () => {
    const n = parseNumber(text);
    if (n !== value) onCommit(n);
    setText(n ? formatNumber(n) : "");
  };

  return (
    <input
      inputMode="numeric"
      aria-label={ariaLabel}
      value={text}
      placeholder={placeholder}
      onChange={(e) => setText(e.target.value ? formatNumber(parseNumber(e.target.value)) : "")}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === "Enter") (e.target as HTMLInputElement).blur();
      }}
      onFocus={(e) => e.target.select()}
      className={cn(
        // compact table cell: 16px on phones (iOS zoom), 14px from tablets up
        "h-10 w-full rounded-lg border border-transparent bg-transparent px-2.5 text-right text-base font-semibold tnum text-ink outline-none transition placeholder:text-faint hover:border-line hover:bg-surface focus:border-brand focus:bg-surface focus:shadow-ring sm:h-9 sm:text-sm",
        className,
      )}
    />
  );
}
