"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { can, loadExpenseFor, requireMember, type SideT } from "@/lib/access";
import { fromDateInput, isUploadUrl, slugify } from "@/lib/utils";
import { createWeddingRecord } from "@/lib/wedding-create";
import { TEMPLATE_IDS } from "@/components/invitation/templates";
import { FONT_IDS } from "@/components/invitation/fonts";
import { MUSIC_IDS } from "@/components/invitation/music-tracks";
import { isDistrict } from "@/lib/districts";
import { EVENT_KINDS, REGIONS, WHO_OPTIONS, type ExpenseUnitT, type ScopeT } from "@/lib/wedding-data";

export type FormState = { error?: string } | undefined;

const createSchema = z.object({
  groomName: z.string().trim().min(2, "Kuyovning ismini kiriting").max(40),
  brideName: z.string().trim().min(2, "Kelinning ismini kiriting").max(40),
  who: z.string(),
  stage: z.string().optional(),
  region: z.string().max(60).optional(),
  district: z.string().max(60).optional(),
  weddingDate: z.string().optional(),
  guestCount: z.coerce.number().int().min(1).max(5000).default(200),
  budget: z.coerce.number().min(0).max(1e13).default(0),
});

export async function createWedding(_: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const raw = Object.fromEntries(formData) as Record<string, string>;
  raw.budget = (raw.budget ?? "").replace(/\D/g, "") || "0";
  const parsed = createSchema.safeParse(raw);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const d = parsed.data;
  if (!WHO_OPTIONS.some((w) => w.id === d.who)) return { error: "To‘yda kim ekaningizni tanlang" };
  const wedding = await createWeddingRecord({
    userId: user.id,
    groomName: d.groomName,
    brideName: d.brideName,
    who: d.who,
    stage: d.stage,
    region: d.region,
    district: d.district,
    weddingDate: fromDateInput(d.weddingDate),
    guestCount: d.guestCount,
    budget: BigInt(Math.round(d.budget)),
  });
  redirect(`/kabinet/${wedding.id}/reja?yangi=1`);
}

export async function updateWedding(
  id: string,
  patch: { groomName?: string; brideName?: string; weddingDate?: string | null; guestCount?: number; budget?: number; region?: string | null; district?: string | null },
) {
  const { member } = await requireMember(id);
  const info = patch.groomName !== undefined || patch.brideName !== undefined || patch.weddingDate !== undefined || patch.guestCount !== undefined || patch.region !== undefined;
  if (info && !can.manageWedding(member)) throw new Error("Ruxsat yo‘q");
  if (patch.budget !== undefined && !can.manageSide(member, member.side)) throw new Error("Ruxsat yo‘q");
  const budget = patch.budget === undefined ? undefined : BigInt(Math.max(0, Math.round(patch.budget)));
  await db.wedding.update({
    where: { id },
    data: {
      groomName: patch.groomName?.trim() || undefined,
      brideName: patch.brideName?.trim() || undefined,
      weddingDate: patch.weddingDate === undefined ? undefined : fromDateInput(patch.weddingDate),
      guestCount: patch.guestCount === undefined ? undefined : Math.max(0, Math.min(5000, Math.round(patch.guestCount))),
      region: patch.region === undefined ? undefined : REGIONS.includes(patch.region ?? "") ? patch.region : null,
      district: patch.region === undefined ? undefined : isDistrict(patch.region, patch.district) ? patch.district : null,
      budgetKuyov: member.side === "KUYOV" ? budget : undefined,
      budgetKelin: member.side === "KELIN" ? budget : undefined,
    },
  });
  revalidatePath(`/kabinet/${id}`, "layout");
}

export async function deleteWedding(id: string) {
  const { member } = await requireMember(id);
  if (!can.deleteWedding(member)) throw new Error("Faqat to‘y egasi o‘chira oladi");
  await db.wedding.delete({ where: { id } });
  redirect("/kabinet");
}

export async function leaveWedding(id: string) {
  const { member } = await requireMember(id);
  if (member.role === "OWNER") throw new Error("To‘y egasi chiqib keta olmaydi");
  await db.weddingMember.delete({ where: { id: member.id } });
  redirect("/kabinet");
}

/* ───────────── Expenses ───────────── */

export type ExpensePatch = {
  title?: string;
  unit?: ExpenseUnitT;
  planned?: number;
  paid?: number;
  scope?: ScopeT;
  isDone?: boolean;
  note?: string | null;
  dueDate?: string | null;
};

function scopeData(scope: ScopeT, side: SideT) {
  if (scope === "SHARED") return { payer: "UMUMIY" as const, visibility: "SHARED" as const };
  return { payer: side, visibility: scope };
}

export async function updateExpense(expenseId: string, patch: ExpensePatch) {
  const { member } = await loadExpenseFor(expenseId);
  await db.expenseItem.update({
    where: { id: expenseId },
    data: {
      title: patch.title?.trim() || undefined,
      unit: patch.unit,
      planned: patch.planned === undefined ? undefined : BigInt(Math.max(0, Math.round(patch.planned))),
      paid: patch.paid === undefined ? undefined : BigInt(Math.max(0, Math.round(patch.paid))),
      isDone: patch.isDone,
      note: patch.note === undefined ? undefined : patch.note,
      dueDate: patch.dueDate === undefined ? undefined : fromDateInput(patch.dueDate),
      ...(patch.scope ? scopeData(patch.scope, member.side) : {}),
      ...(patch.scope === "PRIVATE" ? { createdById: member.userId } : {}),
    },
  });
}

export async function addExpense(weddingId: string, stage: number, title: string, scope: ScopeT = "SIDE") {
  const { member } = await requireMember(weddingId);
  if (!can.edit(member)) throw new Error("Ruxsat yo‘q");
  const last = await db.expenseItem.findFirst({ where: { weddingId }, orderBy: { order: "desc" }, select: { order: true } });
  const item = await db.expenseItem.create({
    data: {
      weddingId,
      stage,
      title: title.trim() || "Yangi xarajat",
      order: (last?.order ?? 0) + 1,
      createdById: member.userId,
      ...scopeData(scope, member.side),
    },
  });
  return { id: item.id, title: item.title, payer: item.payer, visibility: item.visibility };
}

export async function deleteExpense(expenseId: string) {
  await loadExpenseFor(expenseId);
  await db.expenseItem.delete({ where: { id: expenseId } });
}

/* ───────────── Events ───────────── */

export type EventInput = {
  kind: string;
  title: string;
  date: string | null;
  time: string | null;
  placeName: string | null;
  address: string | null;
  lat: number | null;
  lng: number | null;
  mapUrl: string | null;
};

async function ownEvent(eventId: string) {
  const ev = await db.weddingEvent.findUnique({ where: { id: eventId }, select: { weddingId: true } });
  if (!ev) throw new Error("Topilmadi");
  const { member } = await requireMember(ev.weddingId);
  if (!can.manageWedding(member)) throw new Error("Ruxsat yo‘q");
  return ev.weddingId;
}

function eventData(e: EventInput) {
  return {
    kind: e.kind,
    title: e.title.trim() || "Tadbir",
    date: fromDateInput(e.date),
    time: e.time || null,
    placeName: e.placeName?.trim() || null,
    address: e.address?.trim() || null,
    lat: e.lat,
    lng: e.lng,
    mapUrl: e.mapUrl?.trim() || null,
  };
}

export async function saveEvent(eventId: string, e: EventInput) {
  const weddingId = await ownEvent(eventId);
  await db.weddingEvent.update({ where: { id: eventId }, data: eventData(e) });
  revalidatePath(`/kabinet/${weddingId}`, "layout");
}

export async function addEvent(weddingId: string, kind: string) {
  const { wedding, member } = await requireMember(weddingId);
  if (!can.manageWedding(member)) throw new Error("Ruxsat yo‘q");
  const k = EVENT_KINDS.find((x) => x.id === kind) ?? EVENT_KINDS[EVENT_KINDS.length - 1];
  const count = await db.weddingEvent.count({ where: { weddingId } });
  await db.weddingEvent.create({
    data: { weddingId, kind: k.id, title: k.label, time: k.time, date: wedding.weddingDate, order: count },
  });
  revalidatePath(`/kabinet/${weddingId}`, "layout");
}

export async function deleteEvent(eventId: string) {
  const weddingId = await ownEvent(eventId);
  await db.weddingEvent.delete({ where: { id: eventId } });
  revalidatePath(`/kabinet/${weddingId}`, "layout");
}

export async function moveEvent(eventId: string, dir: -1 | 1) {
  const weddingId = await ownEvent(eventId);
  const events = await db.weddingEvent.findMany({ where: { weddingId }, orderBy: [{ order: "asc" }, { id: "asc" }] });
  const idx = events.findIndex((e) => e.id === eventId);
  const j = idx + dir;
  if (idx < 0 || j < 0 || j >= events.length) return;
  [events[idx], events[j]] = [events[j], events[idx]];
  await db.$transaction(events.map((e, i) => db.weddingEvent.update({ where: { id: e.id }, data: { order: i } })));
  revalidatePath(`/kabinet/${weddingId}`, "layout");
}

/* ───────────── Invitation ───────────── */

export type InvitationInput = {
  templateId: string;
  fontId: string;
  headline: string;
  message: string;
  hosts: string | null;
  showRsvp: boolean;
  showGifts: boolean;
  giftCardNumber: string | null;
  giftCardHolder: string | null;
  giftPayLink: string | null;
  giftNote: string | null;
  isPublished: boolean;
  photoUrl?: string | null;
  musicTrack?: string | null;
};

export async function saveInvitation(weddingId: string, input: InvitationInput) {
  const { member } = await requireMember(weddingId);
  if (!can.manageWedding(member)) throw new Error("Ruxsat yo‘q");
  const clean = (s: string | null) => (s && s.trim() ? s.trim().slice(0, 600) : null);
  const payLink = clean(input.giftPayLink);
  const data = {
    templateId: TEMPLATE_IDS.includes(input.templateId) ? input.templateId : "naqsh",
    fontId: FONT_IDS.includes(input.fontId) ? input.fontId : "auto",
    headline: input.headline.trim().slice(0, 120) || "Nikoh to‘yimizga taklif etamiz",
    message: input.message.trim().slice(0, 600),
    hosts: clean(input.hosts),
    showRsvp: input.showRsvp,
    showGifts: input.showGifts,
    giftCardNumber: clean(input.giftCardNumber)?.replace(/[^\d ]/g, "") ?? null,
    giftCardHolder: clean(input.giftCardHolder),
    giftPayLink: payLink && /^https?:\/\//.test(payLink) ? payLink : null,
    giftNote: clean(input.giftNote),
    photoUrl: input.photoUrl === undefined ? undefined : isUploadUrl(input.photoUrl) ? input.photoUrl : null,
    musicTrack: input.musicTrack === undefined ? undefined : MUSIC_IDS.includes(input.musicTrack ?? "") ? input.musicTrack : null,
    isPublished: input.isPublished,
  };
  await db.invitation.upsert({ where: { weddingId }, create: { weddingId, ...data }, update: data });
  const w = await db.wedding.findUnique({ where: { id: weddingId }, select: { slug: true } });
  revalidatePath(`/kabinet/${weddingId}`, "layout");
  if (w) revalidatePath(`/t/${w.slug}`);
}

export async function updateSlug(weddingId: string, slug: string) {
  const { member } = await requireMember(weddingId);
  if (!can.manageWedding(member)) return { error: "Ruxsat yo‘q" };
  const s = slugify(slug);
  if (s.length < 3) return { error: "Havola kamida 3 ta belgidan iborat bo‘lsin" };
  const taken = await db.wedding.findFirst({ where: { slug: s, NOT: { id: weddingId } } });
  if (taken) return { error: "Bu havola band, boshqasini tanlang" };
  await db.wedding.update({ where: { id: weddingId }, data: { slug: s } });
  revalidatePath(`/kabinet/${weddingId}`, "layout");
  return { slug: s };
}

/* ───────────── Guests' entries (owner side) ───────────── */

export async function deleteGift(giftId: string) {
  const g = await db.gift.findUnique({ where: { id: giftId }, select: { weddingId: true } });
  if (!g) return;
  const { member } = await requireMember(g.weddingId);
  if (!can.seeGifts(member)) throw new Error("Ruxsat yo‘q");
  await db.gift.delete({ where: { id: giftId } });
  revalidatePath(`/kabinet/${g.weddingId}`, "layout");
}

export async function deleteRsvp(rsvpId: string) {
  const r = await db.rsvp.findUnique({ where: { id: rsvpId }, select: { weddingId: true } });
  if (!r) return;
  const { member } = await requireMember(r.weddingId);
  if (!can.manageWedding(member)) throw new Error("Ruxsat yo‘q");
  await db.rsvp.delete({ where: { id: rsvpId } });
  revalidatePath(`/kabinet/${r.weddingId}`, "layout");
}
