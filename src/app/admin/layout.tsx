import Link from "next/link";
import { LogOut, ShieldCheck } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { logoutAdmin } from "@/app/actions/admin-auth";
import { LogoMark } from "@/components/brand";
import { AdminNav } from "@/components/admin/admin-nav";

export const metadata = { title: "Boshqaruv", robots: { index: false, follow: false } };

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const admin = await requireAdmin();
  const pending = await db.vendor.count({ where: { status: "PENDING" } });
  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-40 border-b border-line bg-paper/90 backdrop-blur-xl">
        <div className="container-page flex h-14 items-center gap-3">
          <Link href="/admin" className="flex items-center gap-2">
            <LogoMark className="size-8" />
            <span className="inline-flex items-center gap-1 rounded-full bg-ink px-2.5 py-1 text-[11.5px] font-bold text-white">
              <ShieldCheck className="size-3.5" /> Boshqaruv
            </span>
          </Link>
          <span className="flex-1" />
          <Link href="/" target="_blank" className="hidden text-[13px] font-semibold text-muted hover:text-ink sm:block">Saytni ochish</Link>
          <span className="text-[13px] font-semibold text-ink-2">{admin.fullName}</span>
          <form action={logoutAdmin}>
            <button className="grid size-9 place-items-center rounded-xl text-muted hover:bg-line-2 hover:text-ink" aria-label="Chiqish" title="Chiqish">
              <LogOut className="size-[18px]" />
            </button>
          </form>
        </div>
        <div className="container-page pb-2.5">
          <AdminNav pending={pending} />
        </div>
      </header>
      <main className="container-page py-6">{children}</main>
    </div>
  );
}
