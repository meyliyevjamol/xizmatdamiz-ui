"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { track } from "@/lib/analytics";
import { notifyRsvp } from "@/lib/bot/notify";

export type PublicState = { ok?: boolean; error?: string } | undefined;

async function publishedWedding(slug: string) {
  return db.wedding.findFirst({
    where: { slug, invitation: { isPublished: true } },
    select: { id: true, invitation: { select: { showRsvp: true, showGifts: true } } },
  });
}

const rsvpSchema = z.object({
  guestName: z.string().trim().min(2, "Ismingizni yozing").max(80),
  phone: z.string().trim().max(30).optional(),
  attending: z.enum(["yes", "no"]),
  people: z.coerce.number().int().min(1).max(20).default(1),
  side: z.string().max(20).optional(),
  message: z.string().trim().max(500).optional(),
  g: z.string().max(20).optional(),
});

export async function submitRsvp(slug: string, _: PublicState, formData: FormData): Promise<PublicState> {
  const w = await publishedWedding(slug);
  if (!w?.invitation?.showRsvp) return { error: "Taklifnoma topilmadi" };
  const parsed = rsvpSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const d = parsed.data;
  const attending = d.attending === "yes";
  const rsvp = await db.rsvp.create({
    data: {
      weddingId: w.id,
      guestName: d.guestName,
      phone: d.phone || null,
      attending,
      people: attending ? d.people : 0,
      side: d.side || null,
      message: d.message || null,
    },
  });
  if (d.g) await db.guest.updateMany({ where: { code: d.g, weddingId: w.id }, data: { rsvpId: rsvp.id } });
  track("rsvp_submitted", { weddingId: w.id });
  await notifyRsvp(w.id, rsvp).catch((e) => console.error("notifyRsvp", e));
  revalidatePath(`/kabinet/${w.id}`, "layout");
  return { ok: true };
}

const giftSchema = z.object({
  guestName: z.string().trim().min(2, "Ismingizni yozing").max(80),
  amount: z.string().optional(),
  message: z.string().trim().max(500).optional(),
});

export async function submitGift(slug: string, _: PublicState, formData: FormData): Promise<PublicState> {
  const w = await publishedWedding(slug);
  if (!w?.invitation?.showGifts) return { error: "Taklifnoma topilmadi" };
  const parsed = giftSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const amountNum = Number((parsed.data.amount ?? "").replace(/\D/g, ""));
  await db.gift.create({
    data: {
      weddingId: w.id,
      guestName: parsed.data.guestName,
      amount: amountNum > 0 ? BigInt(Math.min(amountNum, 1e12)) : null,
      message: parsed.data.message || null,
    },
  });
  revalidatePath(`/kabinet/${w.id}`, "layout");
  return { ok: true };
}
