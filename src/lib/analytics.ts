import "server-only";
import { db } from "./db";

export const FUNNEL = [
  { id: "draft_started", label: "Taklifnoma boshlandi" },
  { id: "bot_redirect_clicked", label: "Telegram’ga o‘tdi" },
  { id: "bot_files_delivered", label: "Bot fayllarni yubordi" },
  { id: "invitation_viewed", label: "Taklifnoma ochildi" },
  { id: "rsvp_submitted", label: "Javob (RSVP) keldi" },
  { id: "vendor_lead_sent", label: "Xizmatga zayavka" },
] as const;

export type EventName = (typeof FUNNEL)[number]["id"] | "calc_opened" | "calc_bot_clicked" | "budget_opened" | "landing_view";

/** Fire-and-forget event log; never throws. */
export function track(name: EventName, ids: { userId?: string | null; weddingId?: string | null; draftId?: string | null } = {}, meta?: Record<string, unknown>) {
  void db.analyticsEvent
    .create({ data: { name, userId: ids.userId ?? null, weddingId: ids.weddingId ?? null, draftId: ids.draftId ?? null, meta: meta as never } })
    .catch((e) => console.error("track", name, e));
}
