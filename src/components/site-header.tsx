import Link from "next/link";
import { Logo } from "./brand";
import { ButtonLink } from "./ui/button";
import { getUser } from "@/lib/auth";
import { BOT_USERNAME } from "@/lib/telegram";
import { SectionStrip } from "./landing/site-extras";

export async function SiteHeader() {
  const user = await getUser();
  return (
    <>
    <header className="sticky top-0 z-50 border-b border-line/70 bg-paper/80 backdrop-blur-xl">
      <div className="container-page flex h-16 items-center justify-between">
        <Logo />
        <nav className="hidden items-center gap-8 text-[14px] font-semibold text-ink-2 md:flex">
          <Link href="/xizmatlar" className="hover:text-brand">Xizmatlar</Link>
          <Link href="/" className="hover:text-brand">Taklifnoma yaratish</Link>
          <Link href="/kalkulyator" className="hover:text-brand">Kalkulyator</Link>
          <a href={`https://t.me/${BOT_USERNAME}?start=vendor`} target="_blank" className="text-gold-600 hover:text-brand">Xizmat qo‘shish</a>
        </nav>
        <div className="flex items-center gap-2">
          {!user && (
            <Link href="/kirish" className="hidden h-10 items-center px-3 text-[14px] font-semibold text-ink-2 hover:text-ink sm:flex">
              Kirish
            </Link>
          )}
          <ButtonLink href={user ? "/kabinet" : "/"} size="sm" className="h-10 px-4">
            {user ? "Kabinet" : "Bepul boshlash"}
          </ButtonLink>
        </div>
      </div>
    </header>
    <div className="md:hidden">
      <SectionStrip botUsername={BOT_USERNAME} loggedIn={!!user} active="/xizmatlar" />
    </div>
    </>
  );
}
