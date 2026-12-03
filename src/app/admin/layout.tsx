import Link from "next/link";
import { ExternalLink, LogOut } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { logoutAdmin } from "@/app/actions/admin-auth";
import { LogoMark } from "@/components/brand";
import { AdminNav } from "@/components/admin/admin-nav";

export const metadata = { title: "Boshqaruv", robots: { index: false, follow: false } };

const iconButton = "grid size-10 shrink-0 place-items-center rounded-full text-muted transition-colors hover:bg-line-2 hover:text-ink";

/**
 * Back-office shell. Phones: a compact top bar with the sections in a sideways-scrolling row.
 * From `lg`: the same block becomes a fixed left sidebar and the page takes the rest of the width.
 */
export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const admin = await requireAdmin();
  const pending = await db.vendor.count({ where: { status: "PENDING" } });
  return (
    <div className="min-h-dvh lg:flex">
      <header className="sticky top-0 z-40 flex flex-col border-b border-line bg-surface/90 backdrop-blur-md lg:h-dvh lg:w-60 lg:shrink-0 lg:self-start lg:border-b-0 lg:border-r lg:bg-surface lg:backdrop-blur-none">
        <div className="flex h-14 shrink-0 items-center gap-1 px-4 sm:px-6 lg:h-16 lg:px-5">
          <Link href="/admin" className="mr-auto flex min-w-0 items-center gap-2.5">
            <LogoMark />
            <span className="truncate text-base font-semibold tracking-tight">Boshqaruv</span>
          </Link>
          <span className="max-w-28 truncate text-[13px] font-medium text-ink-2 sm:max-w-48 lg:hidden">{admin.fullName}</span>
          <Link href="/" target="_blank" className={`${iconButton} lg:hidden`} aria-label="Saytni ochish" title="Saytni ochish">
            <ExternalLink className="size-4" />
          </Link>
          <form action={logoutAdmin} className="-mr-2 lg:hidden">
            <button className={iconButton} aria-label="Chiqish" title="Chiqish">
              <LogOut className="size-4" />
            </button>
          </form>
        </div>

        <div className="lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:py-2">
          <AdminNav pending={pending} />
        </div>

        <div className="hidden shrink-0 border-t border-line p-3 lg:block">
          <Link href="/" target="_blank" className="flex h-10 items-center gap-2.5 rounded-lg px-3 text-sm font-medium text-muted transition-colors hover:bg-line-2/60 hover:text-ink">
            <ExternalLink className="size-4 shrink-0" />
            Saytni ochish
          </Link>
          <div className="mt-1 flex items-center gap-1 pl-3">
            <span className="min-w-0 flex-1 truncate text-[13px] font-medium text-ink-2">{admin.fullName}</span>
            <form action={logoutAdmin}>
              <button className={iconButton} aria-label="Chiqish" title="Chiqish">
                <LogOut className="size-4" />
              </button>
            </form>
          </div>
        </div>
      </header>

      <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
    </div>
  );
}
