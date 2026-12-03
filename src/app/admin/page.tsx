import { ChevronRight } from "lucide-react";
import { db } from "@/lib/db";
import { FUNNEL } from "@/lib/analytics";
import { formatNumber } from "@/lib/utils";
import { ButtonLink } from "@/components/ui/button";
import { PageTitle } from "@/components/ui/card";
import { Panel, Stat, Stats, when } from "@/components/admin/ui";

export default async function AdminDashboard() {
  const since30 = daysAgo(30);
  const since1 = daysAgo(1);
  const [users, users1, invPublished, drafts, drafts1, views, rsvps, leads, vendorsLive, pending, counts, landing1, recentUsers, recentInv] = await Promise.all([
    db.user.count(),
    db.user.count({ where: { createdAt: { gte: since1 } } }),
    db.invitation.count({ where: { isPublished: true } }),
    db.guestDraft.count(),
    db.guestDraft.count({ where: { createdAt: { gte: since1 } } }),
    db.invitation.aggregate({ _sum: { viewsCount: true } }),
    db.rsvp.count(),
    db.vendorLead.count(),
    db.vendor.count({ where: { status: "APPROVED", isActive: true } }),
    db.vendor.count({ where: { status: "PENDING" } }),
    db.analyticsEvent.groupBy({ by: ["name"], where: { createdAt: { gte: since30 } }, _count: { _all: true } }),
    db.analyticsEvent.count({ where: { name: "landing_view", createdAt: { gte: since1 } } }),
    db.user.findMany({ orderBy: { createdAt: "desc" }, take: 6, select: { id: true, fullName: true, createdAt: true, telegramId: true, phone: true } }),
    db.wedding.findMany({ where: { invitation: { isNot: null } }, orderBy: { createdAt: "desc" }, take: 6, select: { id: true, slug: true, groomName: true, brideName: true, createdAt: true, invitation: { select: { viewsCount: true, isPublished: true } } } }),
  ]);
  const count = (n: string) => counts.find((c) => c.name === n)?._count._all ?? 0;
  const funnel = [{ id: "landing_view", label: "Saytga kirdi" }, ...FUNNEL];
  const top = Math.max(1, ...funnel.map((f) => count(f.id)));

  return (
    <>
      <PageTitle title="Ko‘rsatkichlar" />
      <div className="flex flex-col gap-6">
        <Stats>
          <Stat label="Foydalanuvchilar" value={users} sub={`bugun +${users1}`} href="/admin/foydalanuvchilar" />
          <Stat label="Taklifnomalar" value={invPublished} sub={`qoralamalar: ${drafts} (bugun +${drafts1})`} href="/admin/taklifnomalar" />
          <Stat label="Taklifnoma ochildi" value={views._sum.viewsCount ?? 0} sub={`javoblar: ${rsvps}`} />
          <Stat label="Saytga kirish (bugun)" value={landing1} sub="bosh sahifa" />
          <Stat label="Katalogda xizmat" value={vendorsLive} href="/admin/xizmatlar?tab=hammasi" />
          <Stat label="Tasdiq kutmoqda" value={pending} href="/admin/xizmatlar?tab=kutmoqda" tone={pending ? "text-warn" : undefined} />
          <Stat label="Zayavkalar" value={leads} href="/admin/zayavkalar" />
          <Stat label="Kalkulyator (30 kun)" value={count("calc_opened")} sub={`Telegram’ga: ${count("calc_bot_clicked")}`} />
        </Stats>

        <Panel title="Voronka" action={<span className="text-[13px] text-muted">Oxirgi 30 kun</span>}>
          <ol className="divide-y divide-line-2">
            {funnel.map((f) => {
              const n = count(f.id);
              return (
                <li key={f.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 px-4 py-3 sm:grid-cols-[13rem_minmax(0,1fr)_4.5rem] sm:px-5">
                  <span className="text-sm font-medium">{f.label}</span>
                  <span className="text-right text-sm font-semibold tnum sm:order-last">{formatNumber(n)}</span>
                  <span className="col-span-2 block h-2 overflow-hidden rounded-full bg-line-2 sm:col-span-1">
                    <span className="block h-full rounded-full bg-brand" style={{ width: `${Math.min(100, (n / top) * 100)}%` }} />
                  </span>
                </li>
              );
            })}
          </ol>
        </Panel>

        <div className="grid gap-6 xl:grid-cols-2">
          <Panel title="Yangi foydalanuvchilar" action={<More href="/admin/foydalanuvchilar" />}>
            <ul className="divide-y divide-line-2">
              {recentUsers.map((u) => (
                <li key={u.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm sm:px-5">
                  <span className="min-w-0 truncate font-medium">{u.fullName}</span>
                  <span className="shrink-0 text-[13px] text-muted">{u.telegramId ? "Telegram" : u.phone} · {when(u.createdAt)}</span>
                </li>
              ))}
              {!recentUsers.length && <li className="px-5 py-8 text-center text-sm text-muted">Hali yo‘q</li>}
            </ul>
          </Panel>
          <Panel title="Yangi taklifnomalar" action={<More href="/admin/taklifnomalar" />}>
            <ul className="divide-y divide-line-2">
              {recentInv.map((w) => (
                <li key={w.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm sm:px-5">
                  <a href={`/t/${w.slug}`} target="_blank" className="min-w-0 truncate font-medium transition-colors hover:text-brand">{w.groomName} & {w.brideName}</a>
                  <span className="shrink-0 text-[13px] text-muted"><span className="tnum">{w.invitation?.viewsCount ?? 0}</span> ochildi · {when(w.createdAt)}</span>
                </li>
              ))}
              {!recentInv.length && <li className="px-5 py-8 text-center text-sm text-muted">Hali yo‘q</li>}
            </ul>
          </Panel>
        </div>
      </div>
    </>
  );
}

function More({ href }: { href: string }) {
  return (
    <ButtonLink href={href} variant="ghost" size="sm" className="-mr-2">
      Hammasi <ChevronRight />
    </ButtonLink>
  );
}

function daysAgo(n: number) {
  return new Date(Date.now() - n * 86_400_000);
}
