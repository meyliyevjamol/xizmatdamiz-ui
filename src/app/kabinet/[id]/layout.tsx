import Link from "next/link";
import { ChevronLeft, ExternalLink } from "lucide-react";
import { requireMember, ROLE_LABEL, SIDE_LABEL } from "@/lib/access";
import { daysUntil, formatDate } from "@/lib/utils";
import { WeddingTabs } from "@/components/cabinet/wedding-tabs";
import { MobileNav } from "@/components/cabinet/mobile-nav";
import { SectionSubnav } from "@/components/cabinet/sections";
import { Badge } from "@/components/ui/card";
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
  const countdown = days !== null && days >= 0 ? (days === 0 ? "Bugun" : `${days} kun qoldi`) : null;

  return (
    <div className="pb-24 lg:pb-0">
      <div className="border-b border-line bg-surface">
        <div className="container-page pt-4 lg:pt-8">
          {many && (
            <Link href="/kabinet?barchasi=1" className="-ml-1 mb-2 inline-flex h-8 items-center gap-1 text-[13px] font-medium text-muted transition-colors hover:text-ink">
              <ChevronLeft className="size-4" /> Barcha to‘ylar
            </Link>
          )}
          <div className="flex items-end justify-between gap-4 pb-4 lg:pb-0">
            <div className="min-w-0">
              {/* the wedding is the context; each page brings its own <h1> */}
              <p className="truncate text-xl font-bold tracking-tight lg:text-2xl">
                {wedding.groomName} <span className="font-normal text-faint">&</span> {wedding.brideName}
              </p>
              <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm text-muted">
                <span>{wedding.weddingDate ? formatDate(wedding.weddingDate, true) : "Sana belgilanmagan"}</span>
                {countdown && <Badge tone="warn">{countdown}</Badge>}
                <Badge tone={kelin ? "rose" : "brand"}>
                  {SIDE_LABEL[member.side]}
                  <span className="hidden sm:inline">
                    {member.relation ? ` · ${member.relation}` : ""} · {ROLE_LABEL[member.role]}
                  </span>
                </Badge>
              </div>
            </div>
            {inv?.isPublished && (
              <Link href={`/t/${wedding.slug}`} target="_blank" className="hidden shrink-0 items-center gap-1.5 pb-0.5 text-sm font-medium text-brand hover:underline lg:inline-flex">
                Taklifnomani ochish <ExternalLink className="size-4" />
              </Link>
            )}
          </div>
          <div className="hidden lg:block">
            <WeddingTabs id={id} taskBadge={myTasks} />
          </div>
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
