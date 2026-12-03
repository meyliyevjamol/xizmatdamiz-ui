import { formatCompact } from "@/lib/utils";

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
      <svg viewBox="0 0 140 140" className="size-full -rotate-90">
        <circle cx="70" cy="70" r={r} fill="none" stroke="#f3eee6" strokeWidth="12" />
        <circle
          cx="70" cy="70" r={r} fill="none"
          stroke={over ? "#e7b3b6" : "#dcc49b"} strokeWidth="12" strokeLinecap="round"
          strokeDasharray={`${pPlanned * c} ${c}`}
        />
        <circle
          cx="70" cy="70" r={r} fill="none"
          stroke="#17463e" strokeWidth="12" strokeLinecap="round"
          strokeDasharray={`${pPaid * c} ${c}`}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">
        <div>
          <div className={`text-[26px] font-extrabold leading-none tracking-tight tnum ${over ? "text-rose" : ""}`}>
            {pct === null ? formatCompact(planned) : `${pct}%`}
          </div>
          <div className="mt-1 text-[11px] font-semibold text-muted">{pct === null ? "reja" : "byudjetdan"}</div>
        </div>
      </div>
    </div>
  );
}
