import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { getVendor } from "@/lib/vendors";
import { db } from "@/lib/db";
import { placeLabel } from "@/lib/districts";
import { myEditableWeddings } from "@/lib/my-weddings";
import { vendorCategory } from "@/lib/wedding-data";
import { SiteHeader } from "@/components/site-header";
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
    <>
      <SiteHeader />
      <main className="container-page pb-20 pt-6">
        <Link href={selected && toy ? `/kabinet/${selected.id}/xizmatlar` : "/xizmatlar"} className="mb-4 inline-flex items-center gap-1 text-[13px] font-semibold text-muted hover:text-ink">
          <ChevronLeft className="size-4" /> Barcha xizmatlar
        </Link>
        <VendorDetail v={v} weddings={weddings} loggedIn={!!user} next={`/xizmatlar/${slug}`} highlightDate={selected?.date} defaultWeddingId={selected?.id} lead={lead} />
      </main>
    </>
  );
}
