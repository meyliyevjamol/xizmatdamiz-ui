import { cn } from "@/lib/utils";

const TONES = {
  brand: "bg-brand-50 text-brand ring-brand-100",
  rose: "bg-rose-50 text-rose ring-rose/15",
  gold: "bg-gold-50 text-gold-600 ring-gold-100",
  ok: "bg-ok-50 text-ok ring-ok/15",
  neutral: "bg-line-2 text-ink-2 ring-line",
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

export function Avatar({ name, size = "md", tone = "gold", className }: { name: string; size?: "sm" | "md" | "lg"; tone?: keyof typeof TONES; className?: string }) {
  const s = { sm: "size-6 text-[10px]", md: "size-9 text-[12px]", lg: "size-11 text-[14px]" }[size];
  return (
    <span title={name} className={cn("grid shrink-0 place-items-center rounded-full font-bold ring-1", s, TONES[tone], className)}>
      {initials(name)}
    </span>
  );
}
