import "server-only";
import { db } from "./db";
import type { SideT } from "./access";
import { EXPENSE_TEMPLATES } from "./wedding-data";
import { roundPrice } from "./calc";

/** Creates the default expense list for one side (or the shared part). `scale` adjusts prices (region × level). */
export async function seedExpenses(weddingId: string, payer: SideT | "UMUMIY", createdById: string, scale = 1) {
  const rows = EXPENSE_TEMPLATES.map((e, i) => ({ ...e, order: i })).filter((e) => (e.payer ?? "UMUMIY") === payer);
  if (!rows.length) return;
  await db.expenseItem.createMany({
    data: rows.map((e) => ({
      weddingId,
      stage: e.stage,
      title: e.title,
      unit: e.unit ?? "FIXED",
      planned: BigInt(scale === 1 ? e.planned : roundPrice(e.planned * scale)),
      payer,
      visibility: payer === "UMUMIY" ? "SHARED" : "SIDE",
      createdById,
      order: e.order,
    })),
  });
}
