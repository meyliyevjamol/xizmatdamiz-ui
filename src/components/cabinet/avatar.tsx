import { cn } from "@/lib/utils";

/** `gold` is kept so older callers still type-check; it renders like `neutral`. */
const TONES = {
  brand: "bg-brand-50 text-brand",
  rose: "bg-rose-50 text-rose",
  gold: "bg-line-2 text-ink-2",
  ok: "bg-ok-50 text-ok",
  neutral: "bg-line-2 text-ink-2",
};

const SIZES = {
  sm: "size-7 text-xs",
  md: "size-9 text-[13px]",
  lg: "size-11 text-sm",
};

export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export function Avatar({ name, size = "md", tone = "neutral", className }: { name: string; size?: "sm" | "md" | "lg"; tone?: keyof typeof TONES; className?: string }) {
  return (
    <span title={name} className={cn("grid shrink-0 place-items-center rounded-full font-semibold", SIZES[size], TONES[tone], className)}>
      {initials(name)}
    </span>
  );
}
