"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { can, requireMember } from "@/lib/access";
import { ALL_ITEM_IDS, JOURNEY, STAGE_IDS, stageIndex } from "@/lib/journey";

export async function setStage(weddingId: string, stage: string) {
  const { member, wedding } = await requireMember(weddingId);
  if (!can.edit(member)) throw new Error("Ruxsat yo‘q");
  if (!STAGE_IDS.includes(stage as never)) throw new Error("Noto‘g‘ri bosqich");
  // moving forward marks earlier stages' items as done
  const idx = stageIndex(stage);
  const earlier = JOURNEY.slice(0, idx).flatMap((s) => s.items.map((i) => i.id));
  const done = idx > stageIndex(wedding.stage) ? [...new Set([...wedding.journeyDone, ...earlier])] : wedding.journeyDone;
  await db.wedding.update({ where: { id: weddingId }, data: { stage, journeyDone: done } });
  revalidatePath(`/kabinet/${weddingId}`, "layout");
}

export async function toggleJourneyItem(weddingId: string, itemId: string, done: boolean) {
  const { member, wedding } = await requireMember(weddingId);
  if (!can.edit(member)) throw new Error("Ruxsat yo‘q");
  if (!ALL_ITEM_IDS.has(itemId)) throw new Error("Topilmadi");
  const set = new Set(wedding.journeyDone);
  if (done) set.add(itemId);
  else set.delete(itemId);
  await db.wedding.update({ where: { id: weddingId }, data: { journeyDone: [...set] } });
  revalidatePath(`/kabinet/${weddingId}`, "layout");
}

/** Turn a plan item into a task (assigned to me by default). */
export async function journeyItemToTask(weddingId: string, itemId: string) {
  const { member } = await requireMember(weddingId);
  if (!can.edit(member)) return { error: "Ruxsat yo‘q" };
  const item = JOURNEY.flatMap((s) => s.items).find((i) => i.id === itemId);
  if (!item) return { error: "Topilmadi" };
  const exists = await db.task.findFirst({ where: { weddingId, title: item.title, status: "TODO" } });
  if (exists) return { error: "Bu vazifa allaqachon bor" };
  const shared = item.side === "UMUMIY";
  await db.task.create({
    data: {
      weddingId,
      title: item.title,
      note: item.desc,
      assigneeId: member.userId,
      createdById: member.userId,
      side: shared ? "UMUMIY" : member.side,
      visibility: shared ? "SHARED" : "SIDE",
    },
  });
  revalidatePath(`/kabinet/${weddingId}`, "layout");
  return { ok: true };
}
