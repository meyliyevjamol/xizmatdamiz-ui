import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { ROLE_LABEL, SIDE_LABEL } from "@/lib/access";
import { daysUntil, formatDate } from "@/lib/utils";
import { OnboardingWizard } from "@/components/onboarding/wizard";
import { NewWeddingButton } from "@/components/cabinet/new-wedding-button";
import { Badge, PageTitle } from "@/components/ui/card";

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
    <div className="container-page py-8 sm:py-12">
      <div className="mx-auto max-w-3xl">
      <PageTitle
        eyebrow={`Assalomu alaykum, ${firstName}`}
        title="Mening to‘ylarim"
        description="Siz a’zo bo‘lgan to‘ylar. Oila a’zolaringizni “Oila” bo‘limi orqali taklif qiling — har kim o‘z tomoni ishlarini yuritadi."
      />

      <ul className="flex flex-col gap-3">
        {memberships.map(({ wedding: w, ...m }) => {
          const days = daysUntil(w.weddingDate);
          const tasks = taskCount[w.id] ?? 0;
          const facts = [
            w.weddingDate ? formatDate(w.weddingDate) : "Sana belgilanmagan",
            `${w._count.members} a’zo`,
            ROLE_LABEL[m.role],
          ];
          return (
            <li key={w.id}>
              <Link href={`/kabinet/${w.id}`} className="flex items-center gap-4 rounded-2xl border border-line bg-surface p-4 transition-colors hover:border-faint sm:p-5">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={m.side === "KELIN" ? "rose" : "brand"}>
                      {SIDE_LABEL[m.side]}
                      {m.relation ? ` · ${m.relation}` : ""}
                    </Badge>
                    {days !== null && days >= 0 && <Badge tone="warn">{days === 0 ? "Bugun" : `${days} kun qoldi`}</Badge>}
                    {days !== null && days < 0 && <Badge>O‘tdi</Badge>}
                    {tasks > 0 && <Badge>{tasks} ta vazifa sizda</Badge>}
                  </div>
                  <div className="mt-2.5 truncate text-xl font-bold tracking-tight sm:text-2xl">
                    {w.groomName} <span className="font-normal text-faint">&</span> {w.brideName}
                  </div>
                  <div className="mt-1 text-sm text-muted">{facts.join(" · ")}</div>
                </div>
                <ChevronRight className="size-5 shrink-0 text-faint" />
              </Link>
            </li>
          );
        })}
      </ul>
      <div className="mt-3">
        <NewWeddingButton />
      </div>
      </div>
    </div>
  );
}
