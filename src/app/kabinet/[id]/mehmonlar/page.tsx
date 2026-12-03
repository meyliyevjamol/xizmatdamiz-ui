import { notFound } from "next/navigation";
import { can, requireMember } from "@/lib/access";
import { db } from "@/lib/db";
import { getWeddingFull, siteUrl } from "@/lib/queries";
import { GuestsBoard } from "@/components/cabinet/guests-board";
import { GuestList } from "@/components/cabinet/guest-list";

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
      <div className="mb-5">
        <h2 className="font-display text-[30px] font-semibold leading-tight tracking-tight">Mehmonlar</h2>
        <p className="mt-1 max-w-2xl text-[14px] text-muted">Mehmonlarga ismi bilan taklifnoma yuboring, kim ochgani va kim kelishini kuzating.</p>
      </div>
      <div className="flex flex-col gap-8">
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
        <div>
          <h3 className="mb-3 text-[18px] font-bold">Kelgan javoblar va to‘yona</h3>
          <GuestsBoard w={w} canSeeGifts={can.seeGifts(member)} canManage={can.manageWedding(member)} />
        </div>
      </div>
    </>
  );
}
