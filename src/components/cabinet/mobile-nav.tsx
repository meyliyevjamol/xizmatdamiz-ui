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
    <nav className="fixed inset-x-0 bottom-0 z-50 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden print:hidden" aria-label="Bo‘limlar">
      <div className="mx-auto grid max-w-lg grid-cols-4">
        {sectionsFor(id).map((s) => {
          const active = s.id === current.id;
          const badge = s.id === "bosh" ? taskBadge : 0;
          return (
            <Link key={s.id} href={s.subs[0].href} aria-current={active ? "page" : undefined} className={cn("flex h-16 flex-col items-center justify-center gap-1 transition-colors", active ? "text-brand" : "text-muted")}>
              <span className="relative">
                <s.icon className="size-6" strokeWidth={active ? 2.2 : 1.8} />
                {!!badge && <span className="absolute -right-2.5 -top-1.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-brand px-1 text-xs font-semibold leading-none text-white ring-2 ring-surface tnum">{badge}</span>}
              </span>
              <span className={cn("text-xs", active ? "font-semibold" : "font-medium")}>{s.short ?? s.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
