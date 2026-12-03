import { db } from "@/lib/db";
import { can, requireMember } from "@/lib/access";
import { getMembers, siteUrl } from "@/lib/queries";
import { FamilyBoard } from "@/components/cabinet/family-board";
import { PageTitle } from "@/components/ui/card";

export const metadata = { title: "Oila va ruxsatlar" };

export default async function FamilyPage({ params }: PageProps<"/kabinet/[id]/oila">) {
  const { id } = await params;
  const { member, wedding } = await requireMember(id);
  const [members, invites] = await Promise.all([
    getMembers(id),
    db.weddingInvite.findMany({ where: { weddingId: id, expiresAt: { gt: new Date() } }, orderBy: { createdAt: "desc" } }),
  ]);
  const active = invites.filter((i) => i.uses < i.maxUses && can.inviteTo(member, i.side));

  return (
    <>
      <PageTitle title="Oila" description="Yaqinlaringizni taklif qiling — to‘yni birga rejalashtiring." />
      <FamilyBoard
        weddingId={id}
        meId={member.userId}
        mySide={member.side}
        members={members}
        invites={active.map((i) => ({
          id: i.id,
          side: i.side,
          role: i.role,
          relation: i.relation,
          isCouple: i.isCouple,
          uses: i.uses,
          maxUses: i.maxUses,
          expiresAt: i.expiresAt.toISOString(),
          url: `${siteUrl()}/qoshilish/${i.id}`,
        }))}
        share={{
          shareExpKuyov: wedding.shareExpKuyov,
          shareExpKelin: wedding.shareExpKelin,
          shareTasksKuyov: wedding.shareTasksKuyov,
          shareTasksKelin: wedding.shareTasksKelin,
        }}
        perms={{
          inviteKUYOV: can.inviteTo(member, "KUYOV"),
          inviteKELIN: can.inviteTo(member, "KELIN"),
          manageKUYOV: can.manageSide(member, "KUYOV"),
          manageKELIN: can.manageSide(member, "KELIN"),
          isOwner: member.role === "OWNER",
        }}
        names={{ groom: wedding.groomName, bride: wedding.brideName }}
      />
    </>
  );
}
