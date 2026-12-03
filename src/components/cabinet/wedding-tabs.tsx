"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { activeSection, sectionsFor } from "./sections";

/** Desktop section tabs (same 4 sections as the phone bottom bar). */
export function WeddingTabs({ id, taskBadge = 0 }: { id: string; taskBadge?: number }) {
  const pathname = usePathname();
  const current = activeSection(pathname, id);
  return (
    <nav className="mt-6 flex gap-6" aria-label="Bo‘limlar">
      {sectionsFor(id).map((s) => {
        const active = s.id === current.id;
        const badge = s.id === "bosh" ? taskBadge : 0;
        return (
          <Link
            key={s.id}
            href={s.subs[0].href}
            aria-current={active ? "page" : undefined}
            className={cn("relative flex shrink-0 items-center gap-2 pb-3.5 text-sm font-medium transition-colors", active ? "text-ink" : "text-muted hover:text-ink")}
          >
            <s.icon className="size-[18px]" />
            {s.label}
            {!!badge && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-brand px-1.5 text-xs font-semibold text-white tnum">{badge}</span>}
            {active && <span className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-ink" />}
          </Link>
        );
      })}
    </nav>
  );
}
