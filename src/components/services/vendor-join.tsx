import { ArrowUpRight } from "lucide-react";
import { BOT_USERNAME } from "@/lib/telegram";
import { buttonClass } from "@/components/ui/button";

/** Shown instead of “nothing found” and under the catalog: vendors join through the bot in a minute. */
export function VendorJoinCard({ empty = false }: { empty?: boolean }) {
  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
      <div className="min-w-0">
        <div className="text-base font-semibold">{empty ? "Bu yo‘nalishda xizmat ko‘rsatasizmi?" : "Xizmat ko‘rsatasizmi?"}</div>
        <p className="mt-1 text-sm leading-relaxed text-muted">Katalogga 1 daqiqada bepul qo‘shiling — zayavkalar to‘g‘ridan-to‘g‘ri Telegram’ingizga keladi.</p>
      </div>
      <a href={`https://t.me/${BOT_USERNAME}?start=vendor`} target="_blank" rel="noreferrer" className={buttonClass("secondary", "md", "shrink-0")}>
        Bepul qo‘shilish <ArrowUpRight />
      </a>
    </div>
  );
}
