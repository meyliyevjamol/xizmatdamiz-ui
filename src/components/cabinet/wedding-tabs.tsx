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
    <nav className="-mx-4 mt-5 flex gap-1 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0">
      {sectionsFor(id).map((s) => {
        const active = s.id === current.id;
        const badge = s.id === "bosh" ? taskBadge : 0;
        return (
          <Link
            key={s.id}
            href={s.subs[0].href}
            className={cn("relative flex shrink-0 items-center gap-2 px-3 pb-3.5 pt-2 text-[14px] font-semibold transition-colors", active ? "text-brand" : "text-muted hover:text-ink")}
          >
            <s.icon className="size-4" />
            {s.label}
            {!!badge && <span className="grid h-[18px] min-w-[18px] place-items-center rounded-full bg-gold px-1 text-[10.5px] font-bold text-white tnum">{badge}</span>}
            <span className={cn("absolute inset-x-2 bottom-0 h-[2.5px] rounded-full transition-all", active ? "bg-brand" : "bg-transparent")} />
          </Link>
        );
      })}
    </nav>
  );
}
