import Link from "next/link";
import { Plus } from "lucide-react";

export function NewWeddingButton() {
  return (
    <Link
      href="/kabinet/yangi"
      className="flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-line py-5 text-[15px] font-semibold text-ink-2 transition-colors hover:border-faint hover:text-ink"
    >
      <Plus className="size-5" /> Yangi to‘y qo‘shish
    </Link>
  );
}
