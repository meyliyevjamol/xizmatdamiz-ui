"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { House, MailOpen, Store, UsersRound } from "lucide-react";
import { cn, formatNumber } from "@/lib/utils";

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

/** Inner tabs of the current section + (on the budget/tasks pages) a budget progress bar. */
export function SectionSubnav({ id, budget }: { id: string; budget: { planned: number; paid: number; limit: number } }) {
  const pathname = usePathname();
  const base = `/kabinet/${id}`;
  const sec = activeSection(pathname, id);
  const pct = budget.planned > 0 ? Math.min(100, Math.round((budget.paid / budget.planned) * 100)) : 0;
  return (
    <div className="mb-5 flex flex-col gap-3">
      {sec.subs.length > 1 && pathname !== base && (
        <div className="-mx-4 flex gap-1.5 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0">
          {sec.subs.map((s) => {
            const active = isSubActive(pathname, s.href, base);
            return (
              <Link
                key={s.href}
                href={s.href}
                className={cn("flex h-10 shrink-0 items-center rounded-full px-4 text-[14px] font-bold transition", active ? "bg-ink text-white" : "bg-surface text-ink-2 ring-1 ring-line")}
              >
                {s.label}
              </Link>
            );
          })}
        </div>
      )}
      {sec.id === "bosh" && pathname !== base && budget.planned > 0 && (
        <div className="rounded-2xl border border-line bg-surface px-4 py-3">
          <div className="flex items-baseline justify-between gap-3 text-[13px]">
            <span className="font-bold">Byudjet</span>
            <span className="text-muted tnum">
              to‘landi <b className="text-ink">{formatNumber(budget.paid)}</b> / {formatNumber(budget.planned)} so‘m
            </span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-line-2">
            <div className="h-full rounded-full bg-brand transition-all" style={{ width: `${pct}%` }} />
          </div>
          {budget.limit > 0 && budget.planned > budget.limit && (
            <div className="mt-1.5 text-[12px] font-semibold text-rose">Reja byudjetdan {formatNumber(budget.planned - budget.limit)} so‘m oshib ketdi</div>
          )}
        </div>
      )}
    </div>
  );
}
