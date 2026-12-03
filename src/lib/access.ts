import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "./db";
import { requireUser } from "./auth";

export type SideT = "KUYOV" | "KELIN";
export type RoleT = "OWNER" | "ADMIN" | "MEMBER" | "VIEWER";
export type VisibilityT = "PRIVATE" | "SIDE" | "SHARED";
export type ShareT = "HIDDEN" | "SUMMARY" | "FULL";

export type Member = {
  id: string;
  userId: string;
  side: SideT;
  role: RoleT;
  relation: string | null;
  isCouple: boolean;
};

export const otherSide = (s: SideT): SideT => (s === "KUYOV" ? "KELIN" : "KUYOV");

/** Current user's membership in a wedding, or redirect. Cached per request. */
export const requireMember = cache(async (weddingId: string) => {
  const user = await requireUser();
  const [wedding, member] = await Promise.all([
    db.wedding.findUnique({ where: { id: weddingId } }),
    db.weddingMember.findUnique({ where: { weddingId_userId: { weddingId, userId: user.id } } }),
  ]);
  if (!wedding || !member) redirect("/kabinet");
  return { user, wedding, member: member as Member };
});

export const can = {
  edit: (m: Member) => m.role !== "VIEWER",
  manageWedding: (m: Member) => m.role === "OWNER" || m.role === "ADMIN",
  manageSide: (m: Member, side: SideT) => m.role === "OWNER" || (m.role === "ADMIN" && m.side === side),
  inviteTo: (m: Member, side: SideT) => m.role === "OWNER" || (m.role === "ADMIN" && m.side === side),
  seeGifts: (m: Member) => m.role === "OWNER" || m.role === "ADMIN" || m.isCouple,
  deleteWedding: (m: Member) => m.role === "OWNER",
};

type ShareCfg = { shareExpKuyov: ShareT; shareExpKelin: ShareT; shareTasksKuyov: boolean; shareTasksKelin: boolean };

/** What the other side shares with me. */
export function sharedWithMe(m: Member, w: ShareCfg) {
  const other = otherSide(m.side);
  return {
    expenses: (other === "KUYOV" ? w.shareExpKuyov : w.shareExpKelin) as ShareT,
    tasks: other === "KUYOV" ? w.shareTasksKuyov : w.shareTasksKelin,
  };
}

/** Prisma filter: expenses this member may see in full. */
export function expenseWhere(m: Member, w: ShareCfg & { id: string }): Prisma.ExpenseItemWhereInput {
  const share = sharedWithMe(m, w);
  const or: Prisma.ExpenseItemWhereInput[] = [
    { visibility: "PRIVATE", createdById: m.userId },
    { payer: "UMUMIY", visibility: { not: "PRIVATE" } },
    { visibility: "SHARED" },
    { payer: m.side, visibility: "SIDE" },
  ];
  if (share.expenses === "FULL") or.push({ payer: otherSide(m.side), visibility: "SIDE" });
  return { weddingId: w.id, OR: or };
}

export function taskWhere(m: Member, w: ShareCfg & { id: string }): Prisma.TaskWhereInput {
  const share = sharedWithMe(m, w);
  const or: Prisma.TaskWhereInput[] = [
    { visibility: "PRIVATE", createdById: m.userId },
    { assigneeId: m.userId },
    { side: "UMUMIY", visibility: { not: "PRIVATE" } },
    { visibility: "SHARED" },
    { side: m.side, visibility: "SIDE" },
  ];
  if (share.tasks) or.push({ side: otherSide(m.side), visibility: "SIDE" });
  return { weddingId: w.id, OR: or };
}

/** Can this member modify the given expense/task? (other side's items are read-only) */
export function canModifyItem(m: Member, item: { payer?: string; side?: string; visibility: string; createdById: string | null }) {
  if (!can.edit(m)) return false;
  if (item.visibility === "PRIVATE") return item.createdById === m.userId;
  const s = item.payer ?? item.side;
  return s === "UMUMIY" || s === m.side;
}

export async function loadExpenseFor(expenseId: string) {
  const exp = await db.expenseItem.findUnique({ where: { id: expenseId } });
  if (!exp) throw new Error("Topilmadi");
  const { member, wedding } = await requireMember(exp.weddingId);
  if (!canModifyItem(member, exp)) throw new Error("Ruxsat yo‘q");
  return { exp, member, wedding };
}

export const SIDE_LABEL: Record<SideT, string> = { KUYOV: "Kuyov tomoni", KELIN: "Kelin tomoni" };
export const ROLE_LABEL: Record<RoleT, string> = {
  OWNER: "To‘y egasi",
  ADMIN: "Tomon boshlig‘i",
  MEMBER: "A’zo",
  VIEWER: "Kuzatuvchi",
};
