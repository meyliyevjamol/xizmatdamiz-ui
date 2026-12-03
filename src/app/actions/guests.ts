"use server";

import { revalidatePath } from "next/cache";
import { customAlphabet } from "nanoid";
import { db } from "@/lib/db";
import { can, requireMember } from "@/lib/access";

const code = customAlphabet("abcdefghijkmnpqrstuvwxyz23456789", 6);

async function editor(weddingId: string) {
  const { member } = await requireMember(weddingId);
  if (!can.edit(member)) throw new Error("Ruxsat yo‘q");
  return member;
}

/** Adds guests from pasted text: one name per line (“Alisher aka va oilasi”). */
export async function addGuests(weddingId: string, text: string, side: string | null) {
  await editor(weddingId);
  const names = [...new Set(text.split(/\r?\n|;/).map((s) => s.replace(/^\s*[\d.)\-•*]+\s*/, "").trim()).filter((s) => s.length >= 2))].slice(0, 300);
  if (!names.length) return { added: 0 };
  const existing = await db.guest.count({ where: { weddingId } });
  if (existing + names.length > 2000) throw new Error("Ro‘yxat juda katta (2000 tagacha)");
  await db.guest.createMany({
    data: names.map((n) => ({ weddingId, name: n.slice(0, 80), code: code(), side: side === "kuyov" || side === "kelin" ? side : null })),
  });
  revalidatePath(`/kabinet/${weddingId}/mehmonlar`);
  return { added: names.length };
}

export async function deleteGuest(weddingId: string, id: string) {
  await editor(weddingId);
  await db.guest.deleteMany({ where: { id, weddingId } });
  revalidatePath(`/kabinet/${weddingId}/mehmonlar`);
}

export async function markGuestSent(weddingId: string, id: string) {
  await editor(weddingId);
  await db.guest.updateMany({ where: { id, weddingId, sentAt: null }, data: { sentAt: new Date() } });
}
