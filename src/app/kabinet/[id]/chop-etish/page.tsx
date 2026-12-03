import { notFound } from "next/navigation";
import { requireMember } from "@/lib/access";
import { getWeddingFull, toCardData } from "@/lib/queries";
import { PrintStudio } from "@/components/cabinet/print-studio";

export const metadata = { title: "Chop etish" };

export default async function PrintPage({ params, searchParams }: PageProps<"/kabinet/[id]/chop-etish">) {
  const { id } = await params;
  const { format } = await searchParams;
  const { member, user } = await requireMember(id);
  const w = await getWeddingFull(id, member);
  if (!w || !w.invitation) notFound();
  return (
    <>
      <div className="mb-5">
        <h2 className="font-display text-[30px] font-semibold leading-tight tracking-tight">Chop etish va yuklab olish</h2>
        <p className="mt-1 max-w-2xl text-[14px] text-muted">
          Bosmaxonaga beriladigan tayyor PDF: 300 DPI, 3 mm bleed va kesish belgilari bilan. Orqa tomonida tadbirlar
          dasturi va onlayn taklifnomaga olib boradigan QR kod bor.
        </p>
      </div>
      <PrintStudio weddingId={w.id} data={toCardData(w, w.invitation)} template={w.invitation.templateId} hasTelegram={!!user.telegramId} initialFormat={typeof format === "string" ? format : undefined} />
    </>
  );
}
