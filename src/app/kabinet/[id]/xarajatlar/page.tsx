import { notFound } from "next/navigation";
import { can, requireMember, sharedWithMe } from "@/lib/access";
import { getWeddingFull, myBudget } from "@/lib/queries";
import { ExpenseCalculator } from "@/components/cabinet/expense-calculator";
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
      <div className="mx-auto mb-4 max-w-3xl">
        <h2 className="font-display text-[30px] font-semibold leading-tight tracking-tight">Xarajatlar</h2>
        <p className="mt-1 text-[14.5px] text-muted">Qatorni bosing — narx va to‘lovni kiriting.</p>
      </div>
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
