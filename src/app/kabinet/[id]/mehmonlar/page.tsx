import { notFound } from "next/navigation";
import { can, requireMember } from "@/lib/access";
import { db } from "@/lib/db";
import { getWeddingFull, siteUrl } from "@/lib/queries";
import { GuestsBoard } from "@/components/cabinet/guests-board";
import { GuestList } from "@/components/cabinet/guest-list";
import { PageTitle } from "@/components/ui/card";

export const metadata = { title: "Mehmonlar" };

export default async function GuestsPage({ params }: PageProps<"/kabinet/[id]/mehmonlar">) {
  const { id } = await params;
  const { member } = await requireMember(id);
  const w = await getWeddingFull(id, member);
  if (!w) notFound();
  const guests = await db.guest.findMany({ where: { weddingId: id }, orderBy: { createdAt: "asc" } });
  const rsvpIds = guests.map((g) => g.rsvpId).filter((x): x is string => !!x);
  const rsvps = rsvpIds.length ? await db.rsvp.findMany({ where: { id: { in: rsvpIds } }, select: { id: true, attending: true, people: true } }) : [];
  const byId = new Map(rsvps.map((r) => [r.id, r]));
  return (
    <>
      <PageTitle title="Mehmonlar" description="Mehmonlarga ismi bilan taklifnoma yuboring, kim ochgani va kim kelishini kuzating." />
      <div className="flex flex-col gap-10">
        <GuestList
          weddingId={id}
          url={`${siteUrl()}/t/${w.slug}`}
          names={`${w.groomName} va ${w.brideName}ning`}
          views={w.invitation?.viewsCount ?? 0}
          published={!!w.invitation?.isPublished}
          canEdit={can.edit(member)}
          guests={guests.map((g) => {
            const r = g.rsvpId ? byId.get(g.rsvpId) : null;
            return {
              id: g.id,
              name: g.name,
              code: g.code,
              side: g.side,
              sentAt: g.sentAt?.toISOString() ?? null,
              openedAt: g.openedAt?.toISOString() ?? null,
              views: g.views,
              rsvp: r ? { attending: r.attending, people: r.people } : null,
            };
          })}
        />
        <section>
          <h2 className="mb-4 text-lg font-semibold tracking-tight">Kelgan javoblar va to‘yona</h2>
          <GuestsBoard w={w} canSeeGifts={can.seeGifts(member)} canManage={can.manageWedding(member)} />
        </section>
      </div>
    </>
  );
}
