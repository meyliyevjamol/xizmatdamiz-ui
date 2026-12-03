"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, ChevronRight, Menu } from "lucide-react";
import { Logo } from "./brand";
import { buttonClass } from "./ui/button";
import { Sheet } from "./ui/sheet";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/", label: "Taklifnoma", desc: "12 ta dizayn — PDF, rasm va onlayn havola bepul" },
  { href: "/xizmatlar", label: "Xizmatlar", desc: "To‘yxona, oshpaz, karnay-surnay, foto, dekor" },
  { href: "/kalkulyator", label: "Kalkulyator", desc: "To‘y qanchaga tushishini 1 daqiqada hisoblang" },
];

export const vendorBotUrl = (botUsername: string) => `https://t.me/${botUsername}?start=vendor`;

const isActive = (pathname: string, href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

/**
 * The one header of every public page: logo, three sections, account.
 * Phones get the same links in a bottom sheet behind the menu button.
 */
export function SiteHeaderView({ loggedIn, botUsername, onHome }: { loggedIn: boolean; botUsername: string; onHome?: () => void }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const account = loggedIn ? { href: "/kabinet", label: "Kabinet" } : { href: "/kirish", label: "Kirish" };

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-surface/90 backdrop-blur-md">
      <div className="container-page flex h-14 items-center gap-1 sm:h-16">
        <span onClick={onHome} className="mr-auto md:mr-6">
          <Logo />
        </span>

        <nav className="mr-auto hidden items-center gap-1 md:flex" aria-label="Bo‘limlar">
          {NAV.map((n) => {
            const on = isActive(pathname, n.href);
            return (
              <Link
                key={n.href}
                href={n.href}
                onClick={n.href === "/" ? onHome : undefined}
                aria-current={on ? "page" : undefined}
                className={cn("rounded-full px-3.5 py-2 text-sm font-medium transition-colors", on ? "bg-line-2 text-ink" : "text-muted hover:text-ink")}
              >
                {n.label}
              </Link>
            );
          })}
        </nav>

        <a href={vendorBotUrl(botUsername)} target="_blank" rel="noreferrer" className="hidden items-center gap-1 px-3 py-2 text-sm font-medium text-muted transition-colors hover:text-ink lg:flex">
          Xizmat qo‘shish <ArrowUpRight className="size-4" />
        </a>
        <Link href={account.href} className={buttonClass(loggedIn ? "primary" : "secondary", "sm", "h-9 sm:h-10 sm:px-4 sm:text-sm")}>
          {account.label}
        </Link>
        <button type="button" onClick={() => setOpen(true)} className="-mr-2 ml-1 grid size-10 place-items-center rounded-full text-ink-2 transition-colors hover:bg-line-2 md:hidden" aria-label="Menyu">
          <Menu className="size-5" />
        </button>
      </div>

      <Sheet open={open} onClose={() => setOpen(false)} title="Bo‘limlar">
        <nav className="flex flex-col pb-2">
          {[...NAV, { href: loggedIn ? "/kabinet" : "/kirish?next=/kabinet", label: "To‘y rejasi va mehmonlar", desc: "Vazifalar, byudjet, mehmonlar ro‘yxati — kabinetda" }].map((n) => (
            <Link
              key={n.href}
              href={n.href}
              onClick={() => {
                setOpen(false);
                if (n.href === "/") onHome?.();
              }}
              className="flex items-center gap-3 border-b border-line-2 py-3.5 last:border-0"
            >
              <span className="min-w-0 flex-1">
                <span className={cn("block text-base font-semibold", isActive(pathname, n.href) && "text-brand")}>{n.label}</span>
                <span className="mt-0.5 block text-[13px] leading-snug text-muted">{n.desc}</span>
              </span>
              <ChevronRight className="size-5 shrink-0 text-faint" />
            </Link>
          ))}
        </nav>
        <a href={vendorBotUrl(botUsername)} target="_blank" rel="noreferrer" onClick={() => setOpen(false)} className="mb-2 mt-3 flex items-center gap-3 rounded-xl bg-paper p-4">
          <span className="min-w-0 flex-1">
            <span className="block text-[15px] font-semibold">Xizmat ko‘rsatasizmi?</span>
            <span className="mt-0.5 block text-[13px] leading-snug text-muted">Katalogga bepul qo‘shiling — zayavkalar Telegram’ga keladi</span>
          </span>
          <ArrowUpRight className="size-5 shrink-0 text-muted" />
        </a>
      </Sheet>
    </header>
  );
}
