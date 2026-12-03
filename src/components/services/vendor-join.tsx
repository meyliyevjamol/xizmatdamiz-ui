import { Store } from "lucide-react";
import { BOT_USERNAME } from "@/lib/telegram";

/** Shown instead of “nothing found” and under the catalog: vendors join through the bot in 1 minute. */
export function VendorJoinCard({ empty = false }: { empty?: boolean }) {
  return (
    <a
      href={`https://t.me/${BOT_USERNAME}?start=vendor`}
      target="_blank"
      className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-3xl border border-gold-100 bg-gold-50 p-5 transition hover:shadow-soft active:scale-[0.99]"
    >
      <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-surface text-gold ring-1 ring-gold-100">
        <Store className="size-6" />
      </span>
      <span className="min-w-0 flex-1 basis-[200px]">
        <span className="block text-[16px] font-bold">{empty ? "Bu yo‘nalishda xizmat ko‘rsatasizmi?" : "Xizmat ko‘rsatuvchimisiz?"}</span>
        <span className="block text-[13.5px] text-muted">1 daqiqada bepul qo‘shiling — zayavkalar to‘g‘ridan-to‘g‘ri Telegram’ingizga keladi.</span>
      </span>
      <span className="w-full shrink-0 rounded-xl bg-brand px-4 py-2.5 text-center text-[14px] font-bold text-white sm:w-auto">Bepul qo‘shilish</span>
    </a>
  );
}
