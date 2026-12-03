import Link from "next/link";
import { ChevronLeft, ExternalLink } from "lucide-react";
import { requireMember, ROLE_LABEL, SIDE_LABEL } from "@/lib/access";
import { daysUntil, formatDate } from "@/lib/utils";
import { WeddingTabs } from "@/components/cabinet/wedding-tabs";
import { MobileNav } from "@/components/cabinet/mobile-nav";
import { SectionSubnav } from "@/components/cabinet/sections";
import { expenseWhere } from "@/lib/access";
import { expenseTotal } from "@/lib/wedding-data";
import { db } from "@/lib/db";

export default async function WeddingLayout({ children, params }: LayoutProps<"/kabinet/[id]">) {
  const { id } = await params;
  const { wedding, member, user } = await requireMember(id);
  const [inv, myTasks, exp, weddingCount] = await Promise.all([
    db.invitation.findUnique({ where: { weddingId: id }, select: { isPublished: true } }),
    db.task.count({ where: { weddingId: id, assigneeId: user.id, status: "TODO" } }),
    db.expenseItem.findMany({ where: expenseWhere(member, wedding), select: { unit: true, planned: true, paid: true } }),
    db.weddingMember.count({ where: { userId: user.id } }),
  ]);
  // the “all weddings” link only matters for people who are in several (e.g. a relative helping two families)
  const many = weddingCount > 1;
  const days = daysUntil(wedding.weddingDate);
  const budget = {
    planned: exp.reduce((s, x) => s + expenseTotal({ unit: x.unit, planned: Number(x.planned) }, wedding.guestCount), 0),
    paid: exp.reduce((s, x) => s + Number(x.paid), 0),
    limit: Number(member.side === "KUYOV" ? wedding.budgetKuyov : wedding.budgetKelin),
  };
  const kelin = member.side === "KELIN";

  return (
    <div className="pb-24 lg:pb-0">
      {/* Phone: compact header */}
      <div className="border-b border-line bg-surface/70 lg:hidden">
        <div className="container-page flex items-center gap-3 py-3">
          {many && (
            <Link href="/kabinet?barchasi=1" className="grid size-10 shrink-0 place-items-center rounded-full bg-line-2 text-ink-2" aria-label="Barcha to‘ylar">
              <ChevronLeft className="size-5" />
            </Link>
          )}
          <div className="min-w-0 flex-1">
            <div className="truncate font-display text-[24px] font-semibold leading-tight">
              {wedding.groomName} <span className="font-normal italic text-gold">&</span> {wedding.brideName}
            </div>
            <div className="flex items-center gap-1.5 truncate text-[12.5px] text-muted">
              <span className={`size-1.5 shrink-0 rounded-full ${kelin ? "bg-rose" : "bg-brand"}`} />
              {SIDE_LABEL[member.side]}
              {wedding.weddingDate ? ` · ${formatDate(wedding.weddingDate)}` : ""}
            </div>
          </div>
          {days !== null && days >= 0 && (
            <div className="shrink-0 rounded-2xl bg-gold-50 px-3 py-1.5 text-center ring-1 ring-gold-100">
              <div className="text-[18px] font-extrabold leading-none text-gold-600 tnum">{days}</div>
              <div className="text-[10px] font-bold uppercase text-gold-600/80">kun</div>
            </div>
          )}
        </div>
      </div>

      {/* Desktop header */}
      <div className="hidden border-b border-line bg-surface/60 lg:block">
        <div className="container-page pt-7">
          {many && (
            <Link href="/kabinet?barchasi=1" className="mb-3 inline-flex items-center gap-1 text-[13px] font-semibold text-muted hover:text-ink">
              <ChevronLeft className="size-4" /> Barcha to‘ylar
            </Link>
          )}
          <div className="flex items-end justify-between">
            <div>
              <h1 className="font-display text-[44px] font-semibold leading-none tracking-tight">
                {wedding.groomName} <span className="font-normal italic text-gold">&</span> {wedding.brideName}
              </h1>
              <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[13px] text-muted">
                <span>{wedding.weddingDate ? formatDate(wedding.weddingDate, true) : "Sana belgilanmagan"}</span>
                {days !== null && days >= 0 && (
                  <span className="rounded-full bg-gold-50 px-2.5 py-0.5 text-[12px] font-bold text-gold-600 ring-1 ring-gold-100">
                    {days === 0 ? "Bugun!" : `${days} kun qoldi`}
                  </span>
                )}
                <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[12px] font-bold ring-1 ${kelin ? "bg-rose-50 text-rose ring-rose/15" : "bg-brand-50 text-brand ring-brand-100"}`}>
                  <span className={`size-1.5 rounded-full ${kelin ? "bg-rose" : "bg-brand"}`} />
                  {SIDE_LABEL[member.side]}
                  {member.relation ? ` · ${member.relation}` : ""} · {ROLE_LABEL[member.role]}
                </span>
              </div>
            </div>
            {inv?.isPublished && (
              <Link href={`/t/${wedding.slug}`} target="_blank" className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-brand hover:underline">
                Taklifnomani ochish <ExternalLink className="size-3.5" />
              </Link>
            )}
          </div>
          <WeddingTabs id={id} taskBadge={myTasks} />
        </div>
      </div>

      <div className="container-page py-5 lg:py-8">
        <SectionSubnav id={id} budget={budget} />
        {children}
      </div>
      <MobileNav id={id} taskBadge={myTasks} />
    </div>
  );
}
