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

export function AdminNav({ pending }: { pending: number }) {
  const path = usePathname();
  return (
    <nav className="-mx-4 flex gap-1 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0">
      {ITEMS.map((it) => {
        const on = it.href === "/admin" ? path === "/admin" : path.startsWith(it.href);
        return (
          <Link
            key={it.href}
            href={it.href}
            className={cn("flex h-10 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[13.5px] font-bold transition", on ? "bg-ink text-white" : "text-ink-2 hover:bg-line-2")}
          >
            <it.icon className="size-4" />
            {it.label}
            {"badgeKey" in it && pending > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-gold px-1 text-[11px] text-white">{pending}</span>}
          </Link>
        );
      })}
    </nav>
  );
}
