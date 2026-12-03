import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { getVendor } from "@/lib/vendors";
import { db } from "@/lib/db";
import { placeLabel } from "@/lib/districts";
import { myEditableWeddings } from "@/lib/my-weddings";
import { vendorCategory } from "@/lib/wedding-data";
import { BOT_USERNAME } from "@/lib/telegram";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { VendorDetail } from "@/components/services/vendor-detail";

export async function generateMetadata({ params }: PageProps<"/xizmatlar/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const v = await getVendor(slug);
  if (!v) return { title: "Xizmat topilmadi" };
  return { title: `${v.name} — ${vendorCategory(v.category).single}, ${v.region}`, description: v.description.slice(0, 160) };
}

export default async function VendorPage({ params, searchParams }: PageProps<"/xizmatlar/[slug]">) {
  const { slug } = await params;
  const { toy } = await searchParams;
  const v = await getVendor(slug);
  if (!v || !v.isActive) notFound();
  const { user, weddings } = await myEditableWeddings();
  const selected = weddings.find((w) => w.id === toy) ?? weddings[0];
  const wd = selected ? await db.wedding.findUnique({ where: { id: selected.id }, select: { region: true, district: true, guestCount: true } }) : null;
  const lead = {
    name: user?.fullName ?? "",
    phone: user?.phone ?? "",
    date: selected?.date ?? null,
    guests: wd?.guestCount ?? null,
    region: wd?.region ? placeLabel(wd.region, wd.district) : null,
    weddingId: selected?.id ?? null,
  };

  return (
    <div className="flex min-h-dvh flex-col bg-surface">
      <SiteHeader />
      <main className="container-page flex-1 pb-16 pt-5 lg:pb-24">
        <Link href={selected && toy ? `/kabinet/${selected.id}/xizmatlar` : "/xizmatlar"} className="-ml-1 mb-4 inline-flex h-9 items-center gap-1 text-sm font-medium text-muted transition-colors hover:text-ink">
          <ChevronLeft className="size-4" /> Barcha xizmatlar
        </Link>
        <VendorDetail v={v} weddings={weddings} loggedIn={!!user} next={`/xizmatlar/${slug}`} highlightDate={selected?.date} defaultWeddingId={selected?.id} lead={lead} />
      </main>
      <SiteFooter botUsername={BOT_USERNAME} />
    </div>
  );
}
