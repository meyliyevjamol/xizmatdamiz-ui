import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowUpRight, CalendarDays, CheckSquare, Users } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { ROLE_LABEL, SIDE_LABEL } from "@/lib/access";
import { daysUntil, formatDate } from "@/lib/utils";
import { CreateWeddingForm } from "@/components/cabinet/create-wedding-form";
import { OnboardingWizard } from "@/components/onboarding/wizard";
import { NewWeddingButton } from "@/components/cabinet/new-wedding-button";
import { Badge, Card, PageTitle } from "@/components/ui/card";

export const metadata = { title: "Mening to‘ylarim" };

/** One wedding per user: the cabinet opens it directly. The list stays at ?barchasi=1 for people in several weddings (e.g. invited relatives). */
export default async function CabinetPage({ searchParams }: PageProps<"/kabinet">) {
  const user = await requireUser();
  const { barchasi } = await searchParams;
  const memberships = await db.weddingMember.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    include: {
      wedding: {
        include: {
          _count: { select: { rsvps: true, members: true } },
        },
      },
    },
  });
  if (memberships.length && !barchasi) redirect(`/kabinet/${memberships[0].weddingId}`);
  const openTasks = await db.task.groupBy({
    by: ["weddingId"],
    where: { assigneeId: user.id, status: "TODO" },
    _count: true,
  });
  const taskCount = Object.fromEntries(openTasks.map((t) => [t.weddingId, t._count]));
  const firstName = user.fullName.split(" ")[0];

  if (!memberships.length) {
    return (
      <div className="container-page py-6 sm:py-10">
        <OnboardingWizard firstName={firstName} />
      </div>
    );
  }

  return (
    <div className="container-page py-6 sm:py-12">
      <PageTitle
        eyebrow={`Assalomu alaykum, ${firstName}`}
        title={memberships.length ? "Mening to‘ylarim" : "Birinchi to‘yingizni qo‘shing"}
        description={
          memberships.length
            ? "Siz a’zo bo‘lgan to‘ylar. Oila a’zolaringizni “Oila” bo‘limi orqali taklif qiling — har kim o‘z tomoni ishlarini yuritadi."
            : "Kelin-kuyov ismlari va sanani kiriting — xarajatlar, vazifalar va taklifnoma avtomatik tayyorlanadi. Keyin oilangizni taklif qilasiz."
        }
      />

      {memberships.length > 0 ? (
        <div className="mx-auto flex max-w-3xl flex-col gap-4">
          {memberships.map(({ wedding: w, ...m }) => {
            const days = daysUntil(w.weddingDate);
            const tasks = taskCount[w.id] ?? 0;
            return (
              <Link key={w.id} href={`/kabinet/${w.id}`} className="group">
                <Card className="relative h-full overflow-hidden p-5 transition duration-200 group-hover:-translate-y-0.5 group-hover:shadow-lift">
                  <div className={`absolute -right-10 -top-10 size-32 rounded-full ${m.side === "KELIN" ? "bg-[#f6e6e3]" : "bg-brand-50"}`} />
                  <div className="relative">
                    <div className="flex items-center justify-between gap-2">
                      <Badge tone={m.side === "KELIN" ? "rose" : "brand"}>
                        {SIDE_LABEL[m.side]}
                        {m.relation ? ` · ${m.relation}` : ""}
                      </Badge>
                      <ArrowUpRight className="size-5 text-faint transition group-hover:text-brand" />
                    </div>
                    <div className="mt-3 font-display text-[30px] font-semibold leading-none tracking-tight">
                      {w.groomName} <span className="font-normal italic text-gold">&</span> {w.brideName}
                    </div>
                    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-muted">
                      <span className="inline-flex items-center gap-1.5">
                        <CalendarDays className="size-4" />
                        {w.weddingDate ? formatDate(w.weddingDate) : "Sana belgilanmagan"}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Users className="size-4" /> {w._count.members} a’zo
                      </span>
                    </div>
                    <div className="mt-5 grid grid-cols-3 gap-2 border-t border-line pt-4">
                      <Stat label="Rolingiz" value={ROLE_LABEL[m.role]} small />
                      <Stat label="Vazifalarim" value={tasks ? String(tasks) : "—"} icon={tasks > 0} />
                      <Stat label={days !== null && days >= 0 ? "Kun qoldi" : "Holat"} value={days === null ? "—" : days >= 0 ? String(days) : "O‘tdi"} />
                    </div>
                  </div>
                </Card>
              </Link>
            );
          })}
          <NewWeddingButton />
        </div>
      ) : (
        <Card className="mx-auto max-w-lg p-5 sm:p-7">
          <CreateWeddingForm />
          <p className="mt-4 text-center text-[13px] text-muted">Sizni boshqa oila taklif qilgan bo‘lsa, yuborilgan havolani oching.</p>
        </Card>
      )}
    </div>
  );
}

function Stat({ label, value, small, icon }: { label: string; value: string; small?: boolean; icon?: boolean }) {
  return (
    <div className="min-w-0">
      <div className="text-[11px] font-semibold uppercase tracking-wider text-faint">{label}</div>
      <div className={`mt-0.5 flex items-center gap-1 truncate font-bold tnum ${small ? "text-[13px] leading-6" : "text-[17px]"} ${icon ? "text-gold-600" : ""}`}>
        {icon && <CheckSquare className="size-4" />}
        {value}
      </div>
    </div>
  );
}
