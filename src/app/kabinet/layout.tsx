import Link from "next/link";
import { LogOut } from "lucide-react";
import { logout } from "@/app/actions/auth";
import { Logo } from "@/components/brand";
import { requireUser } from "@/lib/auth";

export default async function CabinetLayout({ children }: LayoutProps<"/kabinet">) {
  const user = await requireUser();
  const initials = user.fullName
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="z-40 border-b border-line bg-paper/85 backdrop-blur-xl lg:sticky lg:top-0">
        <div className="container-page flex h-14 items-center justify-between lg:h-16">
          <Logo href="/kabinet" />
          <div className="flex items-center gap-2">
            <Link href="/xizmatlar" className="mr-2 hidden text-[13.5px] font-semibold text-ink-2 hover:text-brand md:block">Xizmatlar katalogi</Link>
            {user.isAdmin && (
              <Link href="/admin" className="mr-2 rounded-full bg-ink px-2.5 py-1 text-[11.5px] font-bold text-white">Admin</Link>
            )}
            <div className="hidden text-right sm:block">
              <div className="text-[13px] font-semibold leading-tight">{user.fullName}</div>
              <div className="text-[11.5px] text-muted tnum">{user.phone}</div>
            </div>
            <div className="grid size-9 place-items-center rounded-full bg-gold-100 text-[12px] font-bold text-gold-600 ring-1 ring-gold/20">
              {initials}
            </div>
            <form action={logout}>
              <button
                className="grid size-9 place-items-center rounded-xl text-muted transition hover:bg-line-2 hover:text-ink"
                title="Chiqish"
                aria-label="Chiqish"
              >
                <LogOut className="size-[18px]" />
              </button>
            </form>
          </div>
        </div>
      </header>
      <main className="flex-1">{children}</main>
    </div>
  );
}
