"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, Inbox, MailOpen, Settings, Store, Users } from "lucide-react";
import { cn } from "@/lib/utils";

const ITEMS = [
  { href: "/admin", label: "Ko‘rsatkichlar", icon: BarChart3 },
  { href: "/admin/foydalanuvchilar", label: "Foydalanuvchilar", icon: Users },
  { href: "/admin/taklifnomalar", label: "Taklifnomalar", icon: MailOpen },
  { href: "/admin/xizmatlar", label: "Xizmatlar", icon: Store, badgeKey: "pending" },
  { href: "/admin/zayavkalar", label: "Zayavkalar", icon: Inbox },
  { href: "/admin/sozlamalar", label: "Sozlamalar", icon: Settings },
] as const;

/** Sections of the panel: a sideways-scrolling row on phones, a vertical list in the sidebar from `lg`. */
export function AdminNav({ pending }: { pending: number }) {
  const path = usePathname();
  return (
    <nav aria-label="Boshqaruv bo‘limlari" className="no-scrollbar flex gap-1 overflow-x-auto px-4 pb-2.5 sm:px-6 lg:flex-col lg:gap-0.5 lg:overflow-visible lg:px-3 lg:pb-0">
      {ITEMS.map((it) => {
        const on = it.href === "/admin" ? path === "/admin" : path.startsWith(it.href);
        return (
          <Link
            key={it.href}
            href={it.href}
            aria-current={on ? "page" : undefined}
            className={cn(
              "flex h-10 shrink-0 items-center gap-2 rounded-full px-3.5 text-sm transition-colors lg:gap-2.5 lg:rounded-lg lg:px-3",
              on ? "bg-line-2 font-semibold text-ink" : "font-medium text-muted hover:bg-line-2/60 hover:text-ink",
            )}
          >
            <it.icon className="size-4 shrink-0" />
            {it.label}
            {"badgeKey" in it && pending > 0 && (
              <span className="grid h-5 min-w-5 place-items-center rounded-full bg-brand px-1.5 text-xs font-semibold text-white tnum lg:ml-auto">{pending}</span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
