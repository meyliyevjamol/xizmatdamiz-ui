import { db } from "@/lib/db";
import { can, canModifyItem, requireMember, taskWhere } from "@/lib/access";
import { getMembers } from "@/lib/queries";
import { TasksBoard } from "@/components/cabinet/tasks-board";
import { PageTitle } from "@/components/ui/card";

export const metadata = { title: "Vazifalar" };

export default async function TasksPage({ params }: PageProps<"/kabinet/[id]/vazifalar">) {
  const { id } = await params;
  const { member, wedding } = await requireMember(id);
  const [tasks, members] = await Promise.all([
    db.task.findMany({
      where: taskWhere(member, wedding),
      orderBy: [{ dueDate: { sort: "asc", nulls: "last" } }, { createdAt: "asc" }],
      include: { assignee: { select: { fullName: true } } },
    }),
    getMembers(id),
  ]);

  return (
    <>
      <PageTitle title="Vazifalar" description="Kim nima qiladi va qachongacha — hammasi bir joyda." />
      <TasksBoard
        weddingId={id}
        meId={member.userId}
        mySide={member.side}
        canEdit={can.edit(member)}
        members={members.map((m) => ({ userId: m.userId, name: m.fullName, relation: m.relation, side: m.side }))}
        tasks={tasks.map((t) => ({
          id: t.id,
          title: t.title,
          note: t.note,
          dueDate: t.dueDate ? t.dueDate.toISOString().slice(0, 10) : null,
          dueTime: t.dueTime,
          side: t.side,
          visibility: t.visibility,
          status: t.status,
          assigneeId: t.assigneeId,
          assigneeName: t.assignee?.fullName ?? null,
          editable: canModifyItem(member, t),
          canToggle: canModifyItem(member, t) || t.assigneeId === member.userId,
        }))}
      />
    </>
  );
}
