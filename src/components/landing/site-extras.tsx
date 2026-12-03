"use client";

import { useState } from "react";
import Link from "next/link";
import { Calculator, ChevronRight, ClipboardList, MailOpen, Menu, Store, Users, UserPlus } from "lucide-react";
import { Sheet } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

export type Section = { href: string; label: string; desc: string; icon: typeof Calculator; tone: string; external?: boolean };

export function sectionsList(botUsername: string, loggedIn: boolean): Section[] {
  return [
    { href: "/", label: "Taklifnoma yaratish", desc: "12 dizayn, surat va musiqa — PDF, PNG va havola bepul", icon: MailOpen, tone: "bg-rose-50 text-rose" },
    { href: "/kalkulyator", label: "Xarajatlar kalkulyatori", desc: "To‘y qanchaga tushishini 1 daqiqada hisoblang", icon: Calculator, tone: "bg-gold-50 text-gold-600" },
    { href: "/xizmatlar", label: "Xizmatlar katalogi", desc: "To‘yxona, oshpaz, karnay-surnay, foto, dekor…", icon: Store, tone: "bg-brand-50 text-brand" },
    {
      href: loggedIn ? "/kabinet" : "/kirish?next=/kabinet",
      label: "To‘y rejasi va mehmonlar",
      desc: "Sovchilikdan kelin salomgacha reja, vazifalar, mehmonlar ro‘yxati",
      icon: ClipboardList,
      tone: "bg-ok-50 text-ok",
    },
    {
      href: `https://t.me/${botUsername}?start=vendor`,
      label: "Xizmatingizni qo‘shing",
      desc: "Xizmat ko‘rsatuvchilar uchun bepul — zayavkalar Telegram’ga keladi",
      icon: UserPlus,
      tone: "bg-ink text-white",
      external: true,
    },
  ];
}

/** Header “menu” button with all sections. */
export function SiteMenu({ botUsername, loggedIn }: { botUsername: string; loggedIn: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="grid size-9 shrink-0 place-items-center rounded-full border border-line bg-surface text-ink-2" aria-label="Menyu">
        <Menu className="size-5" />
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title="Xizmatdamiz24">
        <div className="flex flex-col gap-2 pb-4">
          {sectionsList(botUsername, loggedIn).map((s) => (
            <Link
              key={s.label}
              href={s.href}
              target={s.external ? "_blank" : undefined}
              onClick={() => setOpen(false)}
              className="flex items-center gap-3.5 rounded-2xl border border-line bg-surface p-3.5 active:scale-[0.99]"
            >
              <span className={cn("grid size-11 shrink-0 place-items-center rounded-xl", s.tone)}>
                <s.icon className="size-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-bold">{s.label}</span>
                <span className="block text-[12.5px] leading-snug text-muted">{s.desc}</span>
              </span>
              <ChevronRight className="size-4 shrink-0 text-faint" />
            </Link>
          ))}
        </div>
      </Sheet>
    </>
  );
}

/** Thin scrollable strip under the header: the invitation stays first, other features are one tap away. */
export function SectionStrip({ botUsername, loggedIn, active = "/" }: { botUsername: string; loggedIn: boolean; active?: string }) {
  const short: Record<string, string> = {
    "Taklifnoma yaratish": "Taklifnoma",
    "Xarajatlar kalkulyatori": "Kalkulyator",
    "Xizmatlar katalogi": "Xizmatlar",
    "To‘y rejasi va mehmonlar": "To‘y rejasi",
    "Xizmatingizni qo‘shing": "Xizmat qo‘shish",
  };
  const items = order(sectionsList(botUsername, loggedIn));
  // every item visible at once (no sideways scrolling that looks cut off on phones)
  return (
    <nav className="border-b border-line/70 bg-paper">
      <div className="mx-auto grid max-w-5xl gap-1 px-2 py-1.5" style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}>
        {items.map((s) => {
          const on = s.href === active;
          return (
            <Link
              key={s.label}
              href={s.href}
              target={s.external ? "_blank" : undefined}
              className={cn(
                "flex min-h-[52px] flex-col items-center justify-center gap-1 rounded-xl px-1 text-center text-[11px] font-bold leading-[1.15] transition",
                on ? "bg-brand text-white" : s.external ? "text-gold-600" : "text-ink-2 active:bg-line-2",
              )}
            >
              <s.icon className="size-[18px] shrink-0" />
              <span className="line-clamp-2">{short[s.label] ?? s.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

/** “What else is here” block under the editor + big vendor sign-up card. */
export function FeaturesSection({ botUsername, loggedIn }: { botUsername: string; loggedIn: boolean }) {
  const list = sectionsList(botUsername, loggedIn);
  const vendor = list.find((s) => s.external)!;
  const rest = list.filter((s) => !s.external && s.href !== "/");
  return (
    <section className="mx-auto mt-8 max-w-5xl px-4">
      <h2 className="font-display text-[30px] font-semibold leading-tight tracking-tight">Taklifnomadan tashqari</h2>
      <p className="mt-1 text-[14.5px] text-muted">To‘yga tayyorgarlikning hammasi bitta joyda — bepul.</p>
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        {rest.map((s) => (
          <Link key={s.label} href={s.href} className="flex items-start gap-3.5 rounded-3xl border border-line bg-surface p-4 transition hover:shadow-soft active:scale-[0.99] sm:flex-col">
            <span className={cn("grid size-12 shrink-0 place-items-center rounded-2xl", s.tone)}>
              <s.icon className="size-6" />
            </span>
            <span className="min-w-0">
              <span className="block text-[16px] font-bold">{s.label}</span>
              <span className="mt-0.5 block text-[13.5px] leading-snug text-muted">{s.desc}</span>
            </span>
          </Link>
        ))}
      </div>

      <div className="mt-3 flex items-center gap-2 rounded-3xl border border-line bg-surface p-4 text-[13.5px] text-ink-2">
        <Users className="size-5 shrink-0 text-gold" />
        <span>
          Har bir mehmonga <b>ismi bilan</b> taklifnoma: “Hurmatli Alisher aka va oilasi!” — kim ochgani va kim kelishi ko‘rinib turadi.
        </span>
      </div>

      <a
        href={vendor.href}
        target="_blank"
        className="relative mt-5 flex flex-col gap-4 overflow-hidden rounded-3xl bg-brand p-6 text-white shadow-[0_24px_50px_-24px_rgb(23_70_62/0.8)] sm:flex-row sm:items-center"
      >
        <div className="pointer-events-none absolute -right-16 -top-16 size-56 rounded-full bg-gold/25 blur-3xl" />
        <span className="relative grid size-14 shrink-0 place-items-center rounded-2xl bg-white/10 ring-1 ring-white/20">
          <Store className="size-7 text-[#ecd29b]" />
        </span>
        <span className="relative min-w-0 flex-1">
          <span className="block text-[12px] font-bold uppercase tracking-[0.16em] text-[#ecd29b]">Xizmat ko‘rsatuvchilar uchun</span>
          <span className="mt-1 block font-display text-[28px] font-semibold leading-tight">Xizmatingizni bepul qo‘shing</span>
          <span className="mt-1.5 block text-[14px] leading-relaxed text-white/80">
            To‘yxona, oshpaz, karnay-surnay, xonanda, foto-video, dekor, libos, bosmaxona… Telegram botda 5 ta savol — 1 daqiqa. To‘y qilayotgan oilalar sizni sana va hudud bo‘yicha topadi, zayavkalar to‘g‘ridan-to‘g‘ri Telegram’ingizga keladi.
          </span>
        </span>
        <span className="relative flex h-12 shrink-0 items-center justify-center gap-2 rounded-2xl bg-[#ecd29b] px-5 text-[15px] font-bold text-[#3d2d12]">
          <UserPlus className="size-5" /> Bepul qo‘shilish
        </span>
      </a>
    </section>
  );
}

/** In the strip the vendor sign-up goes right after “Taklifnoma” so it is visible without scrolling. */
function order(list: Section[]) {
  const vendor = list.filter((s) => s.external);
  const rest = list.filter((s) => !s.external);
  return [rest[0], ...vendor, ...rest.slice(1)];
}
