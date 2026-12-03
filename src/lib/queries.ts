import "server-only";
import { db } from "./db";
import type { CardData } from "@/components/invitation/types";
import { canModifyItem, can, expenseWhere, otherSide, sharedWithMe, type Member } from "./access";

export function siteUrl() {
  return (process.env.PUBLIC_URL ?? process.env.URL ?? "http://localhost:3000").replace(/\/$/, "");
}

/**
 * Loads a wedding. With `viewer`, private data (expenses, gifts) is filtered to what that member may see.
 * Without a viewer (public invitation page) expenses and gifts are omitted entirely.
 */
export async function getWeddingFull(id: string, viewer?: Member) {
  const w = await db.wedding.findUnique({
    where: { id },
    include: {
      events: { orderBy: [{ order: "asc" }, { id: "asc" }] },
      invitation: true,
      rsvps: { orderBy: { createdAt: "desc" } },
    },
  });
  if (!w) return null;

  const expenses = viewer
    ? await db.expenseItem.findMany({
        where: expenseWhere(viewer, w),
        orderBy: [{ stage: "asc" }, { order: "asc" }],
        include: { vendor: { select: { name: true, slug: true } } },
      })
    : [];
  const gifts = viewer && can.seeGifts(viewer) ? await db.gift.findMany({ where: { weddingId: id }, orderBy: { createdAt: "desc" } }) : [];

  // Other side's total when they share "summary only"
  let otherSummary: number | null = null;
  if (viewer && sharedWithMe(viewer, w).expenses === "SUMMARY") {
    const rows = await db.expenseItem.findMany({
      where: { weddingId: id, payer: otherSide(viewer.side), visibility: "SIDE" },
      select: { unit: true, planned: true },
    });
    otherSummary = rows.reduce((s, x) => s + (x.unit === "PER_PERSON" ? Number(x.planned) * w.guestCount : Number(x.planned)), 0);
  }

  return {
    id: w.id,
    slug: w.slug,
    groomName: w.groomName,
    brideName: w.brideName,
    weddingDate: w.weddingDate ? w.weddingDate.toISOString() : null,
    budgetKuyov: Number(w.budgetKuyov),
    budgetKelin: Number(w.budgetKelin),
    guestCount: w.guestCount,
    share: { shareExpKuyov: w.shareExpKuyov, shareExpKelin: w.shareExpKelin, shareTasksKuyov: w.shareTasksKuyov, shareTasksKelin: w.shareTasksKelin },
    otherSummary,
    events: w.events.map((e) => ({
      id: e.id,
      kind: e.kind,
      title: e.title,
      date: e.date ? e.date.toISOString() : null,
      time: e.time,
      placeName: e.placeName,
      address: e.address,
      lat: e.lat,
      lng: e.lng,
      mapUrl: e.mapUrl,
    })),
    expenses: expenses.map((x) => ({
      id: x.id,
      stage: x.stage,
      title: x.title,
      unit: x.unit,
      planned: Number(x.planned),
      paid: Number(x.paid),
      payer: x.payer,
      visibility: x.visibility,
      isDone: x.isDone,
      note: x.note,
      dueDate: x.dueDate ? x.dueDate.toISOString().slice(0, 10) : null,
      vendor: x.vendor,
      editable: viewer ? canModifyItem(viewer, x) : false,
    })),
    invitation: w.invitation
      ? {
          templateId: w.invitation.templateId,
          fontId: w.invitation.fontId,
          photoUrl: w.invitation.photoUrl,
          musicTrack: w.invitation.musicTrack,
          viewsCount: w.invitation.viewsCount,
          headline: w.invitation.headline,
          message: w.invitation.message,
          hosts: w.invitation.hosts,
          showRsvp: w.invitation.showRsvp,
          showGifts: w.invitation.showGifts,
          giftCardNumber: w.invitation.giftCardNumber,
          giftCardHolder: w.invitation.giftCardHolder,
          giftPayLink: w.invitation.giftPayLink,
          giftNote: w.invitation.giftNote,
          isPublished: w.invitation.isPublished,
        }
      : null,
    gifts: gifts.map((g) => ({
      id: g.id,
      guestName: g.guestName,
      amount: g.amount === null ? null : Number(g.amount),
      message: g.message,
      createdAt: g.createdAt.toISOString(),
    })),
    rsvps: w.rsvps.map((r) => ({
      id: r.id,
      guestName: r.guestName,
      phone: r.phone,
      attending: r.attending,
      people: r.people,
      side: r.side,
      message: r.message,
      createdAt: r.createdAt.toISOString(),
    })),
  };
}

export type WeddingFull = NonNullable<Awaited<ReturnType<typeof getWeddingFull>>>;
export type ExpenseRow = WeddingFull["expenses"][number];
export type EventRow = WeddingFull["events"][number];
export type InvitationRow = NonNullable<WeddingFull["invitation"]>;

export function myBudget(w: { budgetKuyov: number; budgetKelin: number }, m: Member) {
  return m.side === "KUYOV" ? w.budgetKuyov : w.budgetKelin;
}

export function toCardData(w: WeddingFull, inv: Pick<InvitationRow, "headline" | "message" | "hosts"> & { fontId?: string; photoUrl?: string | null }): CardData {
  return {
    groomName: w.groomName,
    brideName: w.brideName,
    weddingDate: w.weddingDate,
    headline: inv.headline,
    message: inv.message,
    hosts: inv.hosts,
    events: w.events,
    url: `${siteUrl()}/t/${w.slug}`,
    fontId: inv.fontId,
    photoUrl: inv.photoUrl ?? null,
  };
}

/** Members list visible to everyone in the wedding (names + relation only). */
export async function getMembers(weddingId: string) {
  const rows = await db.weddingMember.findMany({
    where: { weddingId },
    include: { user: { select: { fullName: true, phone: true, telegramId: true } } },
    orderBy: [{ side: "asc" }, { createdAt: "asc" }],
  });
  return rows.map((r) => ({
    id: r.id,
    userId: r.userId,
    side: r.side,
    role: r.role,
    relation: r.relation,
    isCouple: r.isCouple,
    fullName: r.user.fullName,
    phone: r.user.phone,
    hasTelegram: !!r.user.telegramId,
  }));
}
export type MemberRow = Awaited<ReturnType<typeof getMembers>>[number];
