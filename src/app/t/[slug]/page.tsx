import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { getUser } from "@/lib/auth";
import { getWeddingFull, toCardData } from "@/lib/queries";
import { formatDate } from "@/lib/utils";
import { InvitationPage } from "@/components/invitation/invitation-page";

async function load(slug: string) {
  const w = await db.wedding.findUnique({ where: { slug }, select: { id: true } });
  if (!w) return null;
  return getWeddingFull(w.id);
}

export async function generateMetadata({ params }: PageProps<"/t/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const w = await load(slug);
  if (!w) return { title: "Taklifnoma topilmadi" };
  const title = `${w.groomName} & ${w.brideName} — to‘y taklifnomasi`;
  const description = w.weddingDate
    ? `${formatDate(w.weddingDate, true)}. Sizni to‘yimizga taklif etamiz!`
    : "Sizni to‘yimizga taklif etamiz!";
  return { title, description, openGraph: { title, description, type: "website" }, robots: { index: false } };
}

export default async function PublicInvitation({ params, searchParams }: PageProps<"/t/[slug]">) {
  const { slug } = await params;
  const w = await load(slug);
  if (!w || !w.invitation) notFound();
  if (!w.invitation.isPublished) {
    const user = await getUser();
    const isMember = user ? await db.weddingMember.findUnique({ where: { weddingId_userId: { weddingId: w.id, userId: user.id } } }) : null;
    if (!isMember) notFound();
  }
  const inv = w.invitation;
  const sp = await searchParams;
  const code = typeof sp.g === "string" ? sp.g.slice(0, 20) : null;
  const guest = code ? await db.guest.findFirst({ where: { code, weddingId: w.id }, select: { name: true, code: true } }) : null;
  const m = typeof sp.m === "string" ? sp.m.replace(/[<>]/g, "").trim().slice(0, 60) : "";
  const personal = guest ? { name: guest.name, code: guest.code } : m.length >= 2 ? { name: m, code: null } : null;
  return (
    <main>
      {!inv.isPublished && (
        <div className="sticky top-0 z-50 bg-ink px-4 py-2 text-center text-[12.5px] font-semibold text-white">
          Qoralama — faqat siz ko‘ryapsiz. Mehmonlar ko‘rishi uchun taklifnomani e’lon qiling.
        </div>
      )}
      <InvitationPage
        data={toCardData(w, inv)}
        template={inv.templateId}
        slug={w.slug}
        personal={personal}
        musicTrack={inv.musicTrack}
        gifts={{
          showRsvp: inv.showRsvp,
          showGifts: inv.showGifts,
          giftCardNumber: inv.giftCardNumber,
          giftCardHolder: inv.giftCardHolder,
          giftPayLink: inv.giftPayLink,
          giftNote: inv.giftNote,
        }}
      />
    </main>
  );
}
