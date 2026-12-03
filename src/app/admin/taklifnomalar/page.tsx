import { db } from "@/lib/db";
import { getTheme } from "@/components/invitation/templates";
import { placeLabel } from "@/lib/districts";
import { formatDate } from "@/lib/utils";
import { Badge, Card, Empty, PageTitle } from "@/components/ui/card";
import { Stat, Stats, Table, Td, Th, when } from "@/components/admin/ui";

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

  type Row = (typeof weddings)[number];
  const status = (w: Row) => (
    <span className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-muted">
      <Badge tone={w.invitation?.isPublished ? "ok" : "neutral"}>{w.invitation?.isPublished ? "e’lon qilingan" : "qoralama"}</Badge>
      {w.invitation?.photoUrl && <span>surat</span>}
      {w.invitation?.photoUrl && w.invitation?.musicTrack && <span aria-hidden>·</span>}
      {w.invitation?.musicTrack && <span>musiqa</span>}
    </span>
  );
  const contact = (w: Row) => w.owner.phone ?? (w.owner.telegramId ? "Telegram" : "");
  const date = (w: Row) => (w.weddingDate ? formatDate(w.weddingDate) : "sana yo‘q");
  const design = (w: Row) => (w.invitation ? getTheme(w.invitation.templateId).name : "—");

  return (
    <>
      <PageTitle title="Taklifnomalar" />
      <div className="flex flex-col gap-6">
        <Stats>
          <Stat label="Boshlangan (saytda)" value={drafts} sub={`Telegram’ga o‘tmagan: ${unclaimed}`} />
          <Stat label="Tayyor taklifnomalar" value={weddings.length} sub={`e’lon qilingan: ${published}`} />
          <Stat label="Jami ochilishlar" value={views} />
          <Stat label="Javoblar (RSVP)" value={weddings.reduce((s, w) => s + w._count.rsvps, 0)} />
        </Stats>

        {weddings.length ? (
          <Card className="overflow-hidden">
            <div className="hidden overflow-x-auto xl:block">
              <Table>
                <thead>
                  <tr>
                    <Th>Kelin-kuyov</Th>
                    <Th>Kim yaratdi</Th>
                    <Th>To‘y</Th>
                    <Th>Dizayn</Th>
                    <Th className="text-right">Ochildi</Th>
                    <Th className="text-right">Javob</Th>
                    <Th className="text-right">Mehmon ro‘yxati</Th>
                    <Th>Yaratilgan</Th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line-2">
                  {weddings.map((w) => (
                    <tr key={w.id}>
                      <Td>
                        <a href={`/t/${w.slug}`} target="_blank" className="font-semibold transition-colors hover:text-brand">{w.groomName} & {w.brideName}</a>
                        <div className="mt-1">{status(w)}</div>
                      </Td>
                      <Td>
                        <div className="font-medium">{w.owner.fullName}</div>
                        <div className="text-[13px] text-muted tnum">{contact(w)}</div>
                      </Td>
                      <Td>
                        <div className="text-ink-2">{date(w)}</div>
                        <div className="text-[13px] text-muted">{placeLabel(w.region, w.district) || "—"}</div>
                      </Td>
                      <Td className="text-ink-2">{design(w)}</Td>
                      <Td className="text-right font-semibold tnum">{w.invitation?.viewsCount ?? 0}</Td>
                      <Td className="text-right tnum">{w._count.rsvps}</Td>
                      <Td className="text-right tnum">{w._count.guests}</Td>
                      <Td className="whitespace-nowrap text-muted">{when(w.createdAt)}</Td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </div>

            <ul className="divide-y divide-line-2 xl:hidden">
              {weddings.map((w) => (
                <li key={w.id} className="flex flex-col gap-2 px-4 py-3.5 text-sm sm:px-5">
                  <div className="flex items-baseline justify-between gap-3">
                    <a href={`/t/${w.slug}`} target="_blank" className="min-w-0 text-[15px] font-semibold transition-colors hover:text-brand">{w.groomName} & {w.brideName}</a>
                    <span className="shrink-0 text-xs text-muted">{when(w.createdAt)}</span>
                  </div>
                  {status(w)}
                  <div className="text-[13px] leading-snug text-muted">
                    <span className="font-medium text-ink-2">{w.owner.fullName}</span>
                    {contact(w) && <span className="tnum"> · {contact(w)}</span>}
                    <br />
                    {date(w)}
                    {placeLabel(w.region, w.district) && ` · ${placeLabel(w.region, w.district)}`} · {design(w)}
                  </div>
                  <dl className="flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-muted">
                    <div className="flex gap-1.5">
                      <dt>Ochildi</dt>
                      <dd className="font-semibold text-ink tnum">{w.invitation?.viewsCount ?? 0}</dd>
                    </div>
                    <div className="flex gap-1.5">
                      <dt>Javob</dt>
                      <dd className="font-semibold text-ink tnum">{w._count.rsvps}</dd>
                    </div>
                    <div className="flex gap-1.5">
                      <dt>Mehmon ro‘yxati</dt>
                      <dd className="font-semibold text-ink tnum">{w._count.guests}</dd>
                    </div>
                  </dl>
                </li>
              ))}
            </ul>
          </Card>
        ) : (
          <Empty title="Hali taklifnoma yo‘q" />
        )}
      </div>
    </>
  );
}
