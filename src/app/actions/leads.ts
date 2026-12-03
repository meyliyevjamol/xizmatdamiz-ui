"use server";

import { z } from "zod";
import { db } from "@/lib/db";
import { getUser } from "@/lib/auth";
import { track } from "@/lib/analytics";
import { deliverLead } from "@/lib/bot/notify";
import { fromDateInput } from "@/lib/utils";

const schema = z.object({
  vendorId: z.string().min(5).max(40),
  name: z.string().trim().min(2, "Ismingizni yozing").max(80),
  phone: z.string().trim().min(7, "Telefon raqamingizni yozing").max(30),
  date: z.string().max(10).optional().nullable(),
  guests: z.number().int().min(0).max(5000).optional().nullable(),
  region: z.string().max(120).optional().nullable(),
  note: z.string().trim().max(400).optional().nullable(),
  weddingId: z.string().max(40).optional().nullable(),
});

/** “Narxini so‘rash / Bo‘shligini bilish” — sends a ready request to the vendor's Telegram. */
export async function requestLead(input: z.input<typeof schema>) {
  const p = schema.safeParse(input);
  if (!p.success) return { error: p.error.issues[0].message };
  const d = p.data;
  const vendor = await db.vendor.findFirst({ where: { id: d.vendorId, status: "APPROVED", isActive: true } });
  if (!vendor) return { error: "Xizmat topilmadi" };
  const user = await getUser();
  const recent = await db.vendorLead.count({ where: { vendorId: vendor.id, phone: d.phone, createdAt: { gt: new Date(Date.now() - 3_600_000) } } });
  if (recent > 0) return { ok: true, duplicate: true };
  const lead = await db.vendorLead.create({
    data: {
      vendorId: vendor.id,
      userId: user?.id ?? null,
      weddingId: d.weddingId ?? null,
      name: d.name,
      phone: d.phone,
      date: fromDateInput(d.date ?? undefined),
      guestCount: d.guests ?? null,
      region: d.region ?? null,
      note: d.note ?? null,
    },
  });
  track("vendor_lead_sent", { userId: user?.id, weddingId: d.weddingId }, { vendorId: vendor.id });
  await deliverLead(lead.id).catch((e) => console.error("deliverLead", e));
  return { ok: true };
}
