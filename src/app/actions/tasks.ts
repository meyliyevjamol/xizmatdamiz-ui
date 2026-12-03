"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { can, canModifyItem, requireMember } from "@/lib/access";
import { fromDateInput, formatDate } from "@/lib/utils";
import { siteUrl } from "@/lib/queries";
import { esc, tg } from "@/lib/telegram";
import type { ScopeT } from "@/lib/wedding-data";

export type TaskInput = {
  title: string;
  note?: string | null;
  dueDate?: string | null;
  dueTime?: string | null;
  assigneeId?: string | null;
  scope: ScopeT;
};

async function notifyAssignee(taskId: string, byUserId: string) {
  const t = await db.task.findUnique({
    where: { id: taskId },
    include: { assignee: { select: { telegramId: true } }, wedding: { select: { id: true, groomName: true, brideName: true } } },
  });
  if (!t?.assignee?.telegramId || t.assigneeId === byUserId) return false;
  const by = await db.user.findUnique({ where: { id: byUserId }, select: { fullName: true } });
  await tg("sendMessage", {
    chat_id: t.assignee.telegramId,
    parse_mode: "HTML",
    text:
      `📝 <b>Sizga yangi vazifa</b>\n\n${esc(t.title)}` +
      (t.dueDate ? `\n📅 ${formatDate(t.dueDate, true)}${t.dueTime ? ` · ${t.dueTime}` : ""}` : "") +
      (t.note ? `\n\n<i>${esc(t.note)}</i>` : "") +
      `\n\n💍 ${esc(t.wedding.groomName)} & ${esc(t.wedding.brideName)} · ${esc(by?.fullName ?? "")}`,
    reply_markup: { inline_keyboard: [[{ text: "Vazifalarni ochish", url: `${siteUrl()}/kabinet/${t.wedding.id}/vazifalar` }]] },
  });
  return true;
}

async function validAssignee(weddingId: string, assigneeId: string | null | undefined) {
  if (!assigneeId) return null;
  const m = await db.weddingMember.findUnique({ where: { weddingId_userId: { weddingId, userId: assigneeId } } });
  return m ? assigneeId : null;
}

function scopeData(scope: ScopeT, side: "KUYOV" | "KELIN") {
  if (scope === "SHARED") return { side: "UMUMIY" as const, visibility: "SHARED" as const };
  return { side, visibility: scope };
}

export async function createTask(weddingId: string, input: TaskInput) {
  const { member } = await requireMember(weddingId);
  if (!can.edit(member)) throw new Error("Ruxsat yo‘q");
  const title = input.title.trim().slice(0, 200);
  if (!title) return { error: "Vazifa nomini yozing" };
  const assigneeId = input.scope === "PRIVATE" ? member.userId : await validAssignee(weddingId, input.assigneeId);
  const t = await db.task.create({
    data: {
      weddingId,
      title,
      note: input.note?.trim() || null,
      dueDate: fromDateInput(input.dueDate),
      dueTime: input.dueTime || null,
      assigneeId,
      createdById: member.userId,
      ...scopeData(input.scope, member.side),
    },
  });
  const notified = await notifyAssignee(t.id, member.userId);
  revalidatePath(`/kabinet/${weddingId}`, "layout");
  return { id: t.id, notified };
}

async function loadTask(taskId: string, mode: "edit" | "toggle") {
  const t = await db.task.findUnique({ where: { id: taskId } });
  if (!t) throw new Error("Topilmadi");
  const { member } = await requireMember(t.weddingId);
  const ok = canModifyItem(member, t) || (mode === "toggle" && t.assigneeId === member.userId);
  if (!ok) throw new Error("Ruxsat yo‘q");
  return { t, member };
}

export async function updateTask(taskId: string, input: Partial<TaskInput>) {
  const { t, member } = await loadTask(taskId, "edit");
  const assigneeId = input.assigneeId === undefined ? undefined : await validAssignee(t.weddingId, input.assigneeId);
  await db.task.update({
    where: { id: taskId },
    data: {
      title: input.title?.trim() || undefined,
      note: input.note === undefined ? undefined : input.note?.trim() || null,
      dueDate: input.dueDate === undefined ? undefined : fromDateInput(input.dueDate),
      dueTime: input.dueTime === undefined ? undefined : input.dueTime || null,
      assigneeId,
      ...(input.scope ? scopeData(input.scope, member.side) : {}),
    },
  });
  if (assigneeId && assigneeId !== t.assigneeId) await notifyAssignee(taskId, member.userId);
  revalidatePath(`/kabinet/${t.weddingId}`, "layout");
}

export async function toggleTask(taskId: string, done: boolean) {
  const { t } = await loadTask(taskId, "toggle");
  await db.task.update({ where: { id: taskId }, data: { status: done ? "DONE" : "TODO", doneAt: done ? new Date() : null } });
  revalidatePath(`/kabinet/${t.weddingId}`, "layout");
}

export async function deleteTask(taskId: string) {
  const { t } = await loadTask(taskId, "edit");
  await db.task.delete({ where: { id: taskId } });
  revalidatePath(`/kabinet/${t.weddingId}`, "layout");
}
