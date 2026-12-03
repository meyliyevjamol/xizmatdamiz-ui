import { cn } from "@/lib/utils";
import type { ComponentProps, ReactNode } from "react";

/** 16px on phones (iOS zooms into anything smaller), 15px from tablets up. */
export const inputClass =
  "h-11 w-full rounded-xl border border-line bg-surface px-3.5 text-base text-ink outline-none transition placeholder:text-faint hover:border-faint focus:border-brand focus:shadow-ring disabled:bg-paper disabled:text-faint sm:text-[15px]";

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={cn(inputClass, className)} {...props} />;
}

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return <textarea className={cn(inputClass, "h-auto min-h-24 py-2.5 leading-relaxed", className)} {...props} />;
}

export function Select({ className, children, ...props }: ComponentProps<"select">) {
  return (
    <div className="relative">
      <select className={cn(inputClass, "appearance-none pr-9", className)} {...props}>
        {children}
      </select>
      <svg className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted" viewBox="0 0 20 20" fill="none" aria-hidden>
        <path d="M6 8l4 4 4-4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  );
}

export function Field({
  label,
  hint,
  error,
  children,
  className,
}: {
  label?: ReactNode;
  hint?: ReactNode;
  error?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={cn("flex flex-col gap-1.5", className)}>
      {label && <span className="text-[13px] font-medium text-ink-2">{label}</span>}
      {children}
      {error ? <span className="text-[13px] font-medium text-rose">{error}</span> : hint ? <span className="text-[13px] leading-snug text-muted">{hint}</span> : null}
    </label>
  );
}

export function Switch({
  checked,
  onChange,
  label,
  description,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: ReactNode;
  description?: ReactNode;
}) {
  return (
    <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className="flex w-full items-start justify-between gap-4 text-left">
      <span className="flex flex-col gap-0.5">
        <span className="text-sm font-medium text-ink">{label}</span>
        {description && <span className="text-[13px] leading-snug text-muted">{description}</span>}
      </span>
      <span className={cn("relative mt-0.5 inline-flex h-6 w-10 shrink-0 rounded-full transition-colors", checked ? "bg-brand" : "bg-line")}>
        <span className={cn("absolute top-0.5 size-5 rounded-full bg-white shadow-soft transition-transform", checked ? "translate-x-[18px]" : "translate-x-0.5")} />
      </span>
    </button>
  );
}

/** Two–four mutually exclusive options in one row. */
export function Segmented<T extends string>({
  value,
  onChange,
  options,
  label,
  className,
}: {
  value: T;
  onChange: (v: T) => void;
  options: readonly { id: T; label: ReactNode }[];
  label?: string;
  className?: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className={cn("grid gap-1 rounded-xl bg-line-2 p-1", className)} style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
      {options.map((o) => {
        const on = o.id === value;
        return (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => !on && onChange(o.id)}
            className={cn("h-10 rounded-lg px-2 text-sm font-semibold transition", on ? "bg-surface text-ink shadow-soft" : "text-muted hover:text-ink")}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
