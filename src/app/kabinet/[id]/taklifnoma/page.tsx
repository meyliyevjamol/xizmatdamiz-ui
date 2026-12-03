import { notFound } from "next/navigation";
import { can, requireMember } from "@/lib/access";
import { getWeddingFull, siteUrl, toCardData } from "@/lib/queries";
import { InvitationEditor } from "@/components/cabinet/invitation-editor";
import { BOT_USERNAME } from "@/lib/telegram";

export const metadata = { title: "Taklifnoma" };

export default async function InvitationEditorPage({ params }: PageProps<"/kabinet/[id]/taklifnoma">) {
  const { id } = await params;
  const { member, user } = await requireMember(id);
  const w = await getWeddingFull(id, member);
  if (!w || !w.invitation) notFound();
  const inv = w.invitation;
  return (
    <>
      <div className="mx-auto mb-4 max-w-5xl">
        <h2 className="font-display text-[30px] font-semibold leading-tight tracking-tight">Taklifnoma</h2>
        <p className="mt-1 text-[14.5px] text-muted">3 qadam: dizayn, matn, yuborish.</p>
      </div>
      <InvitationEditor weddingId={w.id} slug={w.slug} initial={inv} card={toCardData(w, inv)} baseUrl={siteUrl()} readOnly={!can.manageWedding(member)} hasTelegram={!!user.telegramId} botUsername={BOT_USERNAME} />
    </>
  );
}
