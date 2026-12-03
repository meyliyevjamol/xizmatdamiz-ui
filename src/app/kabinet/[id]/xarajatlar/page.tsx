import { notFound } from "next/navigation";
import { can, requireMember, sharedWithMe } from "@/lib/access";
import { getWeddingFull, myBudget } from "@/lib/queries";
import { ExpenseCalculator } from "@/components/cabinet/expense-calculator";
import { PageTitle } from "@/components/ui/card";
import { track } from "@/lib/analytics";

export const metadata = { title: "Xarajatlar kalkulyatori" };

export default async function ExpensesPage({ params }: PageProps<"/kabinet/[id]/xarajatlar">) {
  const { id } = await params;
  const { member, wedding, user } = await requireMember(id);
  track("budget_opened", { userId: user.id, weddingId: id });
  const w = await getWeddingFull(id, member);
  if (!w) notFound();
  return (
    <>
      <PageTitle title="Xarajatlar" description="Qatorni bosing — narx va to‘lovni kiriting." />
      <ExpenseCalculator
        weddingId={w.id}
        initialItems={w.expenses}
        initialGuests={w.guestCount}
        initialBudget={myBudget(w, member)}
        title={`${w.groomName} va ${w.brideName}`}
        mySide={member.side}
        otherShare={sharedWithMe(member, wedding).expenses}
        otherSummary={w.otherSummary}
        canEdit={can.edit(member)}
        canEditBudget={can.manageSide(member, member.side)}
        canEditGuests={can.manageWedding(member)}
      />
    </>
  );
}
