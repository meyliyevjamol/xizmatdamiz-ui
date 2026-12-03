import { cn, formatCompact } from "@/lib/utils";

export function BudgetRing({ budget, planned, paid, size = 148 }: { budget: number; planned: number; paid: number; size?: number }) {
  const r = 58;
  const c = 2 * Math.PI * r;
  const base = Math.max(budget, planned, 1);
  const pPlanned = Math.min(planned / base, 1);
  const pPaid = Math.min(paid / base, 1);
  const over = budget > 0 && planned > budget;
  const pct = budget ? Math.round((planned / budget) * 100) : null;

  return (
    <div className="relative shrink-0 self-center justify-self-center" style={{ width: size, height: size }}>
      <svg viewBox="0 0 140 140" className="size-full -rotate-90" aria-hidden>
        <circle cx="70" cy="70" r={r} fill="none" strokeWidth="12" className="stroke-line-2" />
        <circle
          cx="70" cy="70" r={r} fill="none"
          strokeWidth="12" strokeLinecap="round"
          strokeDasharray={`${pPlanned * c} ${c}`}
          className={over ? "stroke-rose/40" : "stroke-brand-100"}
        />
        <circle
          cx="70" cy="70" r={r} fill="none"
          strokeWidth="12" strokeLinecap="round"
          strokeDasharray={`${pPaid * c} ${c}`}
          className="stroke-brand"
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">
        <div>
          <div className={cn("text-2xl font-bold leading-none tracking-tight tnum", over && "text-rose")}>
            {pct === null ? formatCompact(planned) : `${pct}%`}
          </div>
          <div className="mt-1 text-xs font-medium text-muted">{pct === null ? "reja" : "byudjetdan"}</div>
        </div>
      </div>
    </div>
  );
}
