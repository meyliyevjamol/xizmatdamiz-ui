"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { House, MailOpen, Store, UsersRound } from "lucide-react";
import { cn, formatCompact, formatNumber } from "@/lib/utils";

/** Cabinet = 4 sections (home hub first); each has inner tabs that map to the existing routes. */
export function sectionsFor(id: string) {
  const base = `/kabinet/${id}`;
  return [
    {
      id: "bosh",
      label: "Bosh sahifa",
      short: "Asosiy",
      icon: House,
      subs: [
        { href: base, label: "Umumiy" },
        { href: `${base}/xarajatlar`, label: "Byudjet" },
        { href: `${base}/vazifalar`, label: "Vazifalar" },
        { href: `${base}/reja`, label: "Yo‘l xaritasi" },
        { href: `${base}/oila`, label: "Oila" },
      ],
    },
    {
      id: "taklifnoma",
      label: "Taklifnoma",
      icon: MailOpen,
      subs: [
        { href: `${base}/taklifnoma`, label: "Muharrir" },
        { href: `${base}/tadbirlar`, label: "Tadbirlar va xarita" },
        { href: `${base}/chop-etish`, label: "Chop etish" },
      ],
    },
    { id: "mehmonlar", label: "Mehmonlar", icon: UsersRound, subs: [{ href: `${base}/mehmonlar`, label: "Mehmonlar" }] },
    { id: "xizmatlar", label: "Xizmatlar", icon: Store, subs: [{ href: `${base}/xizmatlar`, label: "Xizmatlar" }] },
  ];
}

export function isSubActive(pathname: string, href: string, base: string) {
  return href === base ? pathname === base : pathname.startsWith(href);
}

export function activeSection(pathname: string, id: string) {
  const base = `/kabinet/${id}`;
  return sectionsFor(id).find((s) => s.subs.some((x) => isSubActive(pathname, x.href, base))) ?? sectionsFor(id)[0];
}

/** Inner tabs of the current section + a compact budget meter (not on the budget page itself, which shows the full summary). */
export function SectionSubnav({ id, budget }: { id: string; budget: { planned: number; paid: number; limit: number } }) {
  const pathname = usePathname();
  const base = `/kabinet/${id}`;
  const sec = activeSection(pathname, id);
  const pct = budget.planned > 0 ? Math.min(100, Math.round((budget.paid / budget.planned) * 100)) : 0;
  const over = budget.limit > 0 && budget.planned > budget.limit ? budget.planned - budget.limit : 0;
  const showBudget = sec.id === "bosh" && pathname !== base && !pathname.startsWith(`${base}/xarajatlar`) && budget.planned > 0;
  return (
    <div className="mb-6 flex flex-col gap-3 empty:hidden lg:flex-row lg:items-center lg:justify-between">
      {sec.subs.length > 1 && pathname !== base && (
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          {sec.subs.map((s) => {
            const active = isSubActive(pathname, s.href, base);
            return (
              <Link
                key={s.href}
                href={s.href}
                aria-current={active ? "page" : undefined}
                className={cn("flex h-10 shrink-0 items-center rounded-full border px-4 text-sm font-medium transition-colors", active ? "border-ink bg-ink text-white" : "border-line bg-surface text-ink-2 hover:border-faint")}
              >
                {s.label}
              </Link>
            );
          })}
        </div>
      )}
      {showBudget && (
        <Link
          href={`${base}/xarajatlar`}
          title={over ? `Reja byudjetdan ${formatNumber(over)} so‘m oshib ketdi` : `To‘landi ${formatNumber(budget.paid)} / ${formatNumber(budget.planned)} so‘m`}
          className="flex h-10 shrink-0 items-center gap-3 rounded-full border border-line bg-surface px-4 text-sm transition-colors hover:border-faint"
        >
          <span className="text-muted">Byudjet</span>
          <span className="h-1.5 min-w-16 flex-1 overflow-hidden rounded-full bg-line-2 lg:w-24 lg:flex-none" aria-hidden>
            <span className={cn("block h-full rounded-full", over ? "bg-rose" : "bg-brand")} style={{ width: `${pct}%` }} />
          </span>
          <span className={cn("font-medium tnum", over && "text-rose")}>
            {formatCompact(budget.paid)} / {formatCompact(budget.planned)} so‘m
          </span>
        </Link>
      )}
    </div>
  );
}
