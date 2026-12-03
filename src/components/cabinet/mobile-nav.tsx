"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { activeSection, sectionsFor } from "./sections";

/** Phone bottom navigation: exactly 4 sections (inner tabs live at the top of each page). */
export function MobileNav({ id, taskBadge = 0 }: { id: string; taskBadge?: number }) {
  const pathname = usePathname();
  const current = activeSection(pathname, id);
  return (
    <nav className="fixed inset-x-0 bottom-0 z-50 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden print:hidden">
      <div className="mx-auto grid max-w-lg grid-cols-4">
        {sectionsFor(id).map((s) => {
          const active = s.id === current.id;
          const badge = s.id === "bosh" ? taskBadge : 0;
          return (
            <Link key={s.id} href={s.subs[0].href} className="relative flex h-16 flex-col items-center justify-center gap-1">
              <span className={cn("relative grid h-8 w-14 place-items-center rounded-full transition", active && "bg-brand-50")}>
                <s.icon className={cn("size-[22px]", active ? "text-brand" : "text-muted")} strokeWidth={active ? 2.3 : 1.8} />
                {!!badge && (
                  <span className="absolute -right-0.5 -top-1 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-gold px-1 text-[10px] font-bold text-white">{badge}</span>
                )}
              </span>
              <span className={cn("text-[11.5px] font-semibold", active ? "text-brand" : "text-muted")}>{s.short ?? s.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
