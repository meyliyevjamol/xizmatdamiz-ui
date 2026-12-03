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
      <header className="z-40 border-b border-line bg-surface lg:sticky lg:top-0">
        <div className="container-page flex h-14 items-center gap-1 lg:h-16">
          <Logo href="/kabinet" className="mr-auto" />
          <Link href="/xizmatlar" className="hidden rounded-full px-3.5 py-2 text-sm font-medium text-muted transition-colors hover:text-ink md:block">
            Xizmatlar katalogi
          </Link>
          {user.isAdmin && (
            <Link href="/admin" className="rounded-full px-3.5 py-2 text-sm font-medium text-muted transition-colors hover:text-ink">
              Admin
            </Link>
          )}
          <div className="ml-2 flex items-center gap-2.5">
            <div className="grid size-9 shrink-0 place-items-center rounded-full bg-line-2 text-[13px] font-semibold text-ink-2" aria-hidden>
              {initials}
            </div>
            <div className="hidden min-w-0 sm:block">
              <div className="truncate text-sm font-medium leading-tight">{user.fullName}</div>
              {user.phone && <div className="text-xs text-muted tnum">{user.phone}</div>}
            </div>
          </div>
          <form action={logout}>
            <button className="-mr-2 ml-1 grid size-10 place-items-center rounded-full text-muted transition-colors hover:bg-line-2 hover:text-ink" title="Chiqish" aria-label="Chiqish">
              <LogOut className="size-[18px]" />
            </button>
          </form>
        </div>
      </header>
      <main className="flex-1">{children}</main>
    </div>
  );
}
