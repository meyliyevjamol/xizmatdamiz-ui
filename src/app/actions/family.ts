"use server";

import { randomBytes } from "crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { can, requireMember, ROLE_LABEL, SIDE_LABEL, type RoleT, type ShareT, type SideT } from "@/lib/access";
import { seedExpenses } from "@/lib/seed-expenses";
import { siteUrl } from "@/lib/queries";
import { esc, tg } from "@/lib/telegram";

export async function createInvite(
  weddingId: string,
  input: { side: SideT; role: RoleT; relation: string | null; isCouple: boolean; maxUses: number },
) {
  const { member } = await requireMember(weddingId);
  if (!can.inviteTo(member, input.side)) return { error: "Bu tomonga taklif qilish huquqingiz yo‘q" };
  if (input.role === "OWNER") return { error: "Noto‘g‘ri rol" };
  if (input.role === "ADMIN" && member.role !== "OWNER" && member.side !== input.side) return { error: "Ruxsat yo‘q" };
  if (input.isCouple) {
    const exists = await db.weddingMember.findFirst({ where: { weddingId, side: input.side, isCouple: true } });
    if (exists) return { error: input.side === "KELIN" ? "Kelin allaqachon qo‘shilgan" : "Kuyov allaqachon qo‘shilgan" };
  }
  const id = randomBytes(12).toString("base64url");
  await db.weddingInvite.create({
    data: {
      id,
      weddingId,
      side: input.side,
      role: input.role,
      relation: input.relation?.trim() || null,
      isCouple: input.isCouple,
      maxUses: input.isCouple ? 1 : Math.max(1, Math.min(20, input.maxUses)),
      createdById: member.userId,
      expiresAt: new Date(Date.now() + 7 * 86_400_000),
    },
  });
  revalidatePath(`/kabinet/${weddingId}/oila`);
  return { url: `${siteUrl()}/qoshilish/${id}` };
}

export async function revokeInvite(inviteId: string) {
  const inv = await db.weddingInvite.findUnique({ where: { id: inviteId } });
  if (!inv) return;
  const { member } = await requireMember(inv.weddingId);
  if (!can.inviteTo(member, inv.side)) throw new Error("Ruxsat yo‘q");
  await db.weddingInvite.delete({ where: { id: inviteId } });
  revalidatePath(`/kabinet/${inv.weddingId}/oila`);
}

export async function joinWedding(token: string) {
  const user = await requireUser();
  const inv = await db.weddingInvite.findUnique({ where: { id: token }, include: { wedding: true } });
  if (!inv || inv.expiresAt < new Date() || inv.uses >= inv.maxUses) return { error: "Taklif havolasi eskirgan yoki ishlatib bo‘lingan" };
  const existing = await db.weddingMember.findUnique({ where: { weddingId_userId: { weddingId: inv.weddingId, userId: user.id } } });
  if (existing) redirect(`/kabinet/${inv.weddingId}`);
  if (inv.isCouple && (await db.weddingMember.findFirst({ where: { weddingId: inv.weddingId, side: inv.side, isCouple: true } }))) {
    return { error: "Bu taklif allaqachon ishlatilgan" };
  }

  const sideHadItems = await db.expenseItem.count({ where: { weddingId: inv.weddingId, payer: inv.side } });
  await db.$transaction([
    db.weddingMember.create({
      data: { weddingId: inv.weddingId, userId: user.id, side: inv.side, role: inv.role, relation: inv.relation, isCouple: inv.isCouple },
    }),
    db.weddingInvite.update({ where: { id: token }, data: { uses: { increment: 1 } } }),
  ]);
  if (!sideHadItems) await seedExpenses(inv.weddingId, inv.side, user.id);

  // Notify the inviter on Telegram
  const inviter = await db.user.findUnique({ where: { id: inv.createdById }, select: { telegramId: true } });
  if (inviter?.telegramId) {
    await tg("sendMessage", {
      chat_id: inviter.telegramId,
      parse_mode: "HTML",
      text: `👋 <b>${esc(user.fullName)}</b> ${esc(inv.wedding.groomName)} & ${esc(inv.wedding.brideName)} to‘yiga qo‘shildi\n${SIDE_LABEL[inv.side]} · ${inv.relation ? esc(inv.relation) + " · " : ""}${ROLE_LABEL[inv.role]}`,
    });
  }
  redirect(`/kabinet/${inv.weddingId}`);
}

export async function updateMember(memberId: string, patch: { role?: RoleT; relation?: string }) {
  const target = await db.weddingMember.findUnique({ where: { id: memberId } });
  if (!target) return;
  const { member } = await requireMember(target.weddingId);
  if (!can.manageSide(member, target.side) || target.role === "OWNER") throw new Error("Ruxsat yo‘q");
  if (patch.role === "OWNER") throw new Error("Noto‘g‘ri rol");
  if (patch.role === "ADMIN" && member.role !== "OWNER" && member.side !== target.side) throw new Error("Ruxsat yo‘q");
  await db.weddingMember.update({ where: { id: memberId }, data: { role: patch.role, relation: patch.relation?.trim() || undefined } });
  revalidatePath(`/kabinet/${target.weddingId}`, "layout");
}

export async function removeMember(memberId: string) {
  const target = await db.weddingMember.findUnique({ where: { id: memberId } });
  if (!target) return;
  const { member } = await requireMember(target.weddingId);
  if (!can.manageSide(member, target.side) || target.role === "OWNER") throw new Error("Ruxsat yo‘q");
  await db.$transaction([
    db.task.updateMany({ where: { weddingId: target.weddingId, assigneeId: target.userId }, data: { assigneeId: null } }),
    db.weddingMember.delete({ where: { id: memberId } }),
  ]);
  revalidatePath(`/kabinet/${target.weddingId}`, "layout");
}

export async function updateShare(weddingId: string, side: SideT, patch: { expenses?: ShareT; tasks?: boolean }) {
  const { member } = await requireMember(weddingId);
  if (!can.manageSide(member, side)) throw new Error("Ruxsat yo‘q");
  await db.wedding.update({
    where: { id: weddingId },
    data:
      side === "KUYOV"
        ? { shareExpKuyov: patch.expenses, shareTasksKuyov: patch.tasks }
        : { shareExpKelin: patch.expenses, shareTasksKelin: patch.tasks },
  });
  revalidatePath(`/kabinet/${weddingId}`, "layout");
}
