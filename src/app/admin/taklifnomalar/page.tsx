import { db } from "@/lib/db";
import { getTheme } from "@/components/invitation/templates";
import { placeLabel } from "@/lib/districts";
import { formatDate } from "@/lib/utils";
import { Panel, Stat, when } from "@/components/admin/ui";

export default async function AdminInvitations() {
  const [weddings, drafts, unclaimed] = await Promise.all([
    db.wedding.findMany({
      where: { invitation: { isNot: null } },
      orderBy: { createdAt: "desc" },
      take: 300,
      select: {
        id: true,
        slug: true,
        groomName: true,
        brideName: true,
        weddingDate: true,
        region: true,
        district: true,
        createdAt: true,
        owner: { select: { fullName: true, phone: true, telegramId: true } },
        invitation: { select: { templateId: true, isPublished: true, viewsCount: true, photoUrl: true, musicTrack: true } },
        _count: { select: { rsvps: true, guests: true, gifts: true } },
      },
    }),
    db.guestDraft.count({ where: { kind: "invite" } }),
    db.guestDraft.count({ where: { kind: "invite", claimedById: null } }),
  ]);
  const published = weddings.filter((w) => w.invitation?.isPublished).length;
  const views = weddings.reduce((s, w) => s + (w.invitation?.viewsCount ?? 0), 0);
  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <Stat label="Boshlangan (saytda)" value={drafts} sub={`Telegram’ga o‘tmagan: ${unclaimed}`} />
        <Stat label="Tayyor taklifnomalar" value={weddings.length} sub={`e’lon qilingan: ${published}`} />
        <Stat label="Jami ochilishlar" value={views} />
        <Stat label="Javoblar (RSVP)" value={weddings.reduce((s, w) => s + w._count.rsvps, 0)} />
      </div>
      <Panel title="Taklifnomalar">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-[13.5px]">
            <thead className="bg-paper text-left text-[12px] uppercase tracking-wider text-muted">
              <tr>
                <th className="px-4 py-2.5">Kelin-kuyov</th>
                <th className="px-4 py-2.5">Kim yaratdi</th>
                <th className="px-4 py-2.5">To‘y</th>
                <th className="px-4 py-2.5">Dizayn</th>
                <th className="px-4 py-2.5 text-right">Ochildi</th>
                <th className="px-4 py-2.5 text-right">Javob</th>
                <th className="px-4 py-2.5 text-right">Mehmon ro‘yxati</th>
                <th className="px-4 py-2.5">Yaratilgan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {weddings.map((w) => (
                <tr key={w.id} className="align-top">
                  <td className="px-4 py-3">
                    <a href={`/t/${w.slug}`} target="_blank" className="font-bold hover:text-brand">{w.groomName} & {w.brideName}</a>
                    <div className="text-[12px] text-muted">{w.invitation?.isPublished ? "e’lon qilingan" : "qoralama"}{w.invitation?.photoUrl ? " · surat" : ""}{w.invitation?.musicTrack ? " · musiqa" : ""}</div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-semibold">{w.owner.fullName}</div>
                    <div className="text-[12px] text-muted">{w.owner.phone ?? (w.owner.telegramId ? "Telegram" : "")}</div>
                  </td>
                  <td className="px-4 py-3 text-muted">
                    <div>{w.weddingDate ? formatDate(w.weddingDate) : "sana yo‘q"}</div>
                    <div className="text-[12px]">{placeLabel(w.region, w.district) || "—"}</div>
                  </td>
                  <td className="px-4 py-3 text-muted">{w.invitation ? getTheme(w.invitation.templateId).name : "—"}</td>
                  <td className="px-4 py-3 text-right font-bold tnum">{w.invitation?.viewsCount ?? 0}</td>
                  <td className="px-4 py-3 text-right tnum">{w._count.rsvps}</td>
                  <td className="px-4 py-3 text-right tnum">{w._count.guests}</td>
                  <td className="px-4 py-3 text-muted">{when(w.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!weddings.length && <div className="px-5 py-10 text-center text-[14px] text-muted">Hali taklifnoma yo‘q</div>}
        </div>
      </Panel>
    </div>
  );
}
