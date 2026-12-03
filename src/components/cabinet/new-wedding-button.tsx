import Link from "next/link";
import { Plus } from "lucide-react";

export function NewWeddingButton() {
  return (
    <Link
      href="/kabinet/yangi"
      className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-line py-5 text-[15px] font-bold text-brand transition hover:border-brand hover:bg-brand-50/40"
    >
      <Plus className="size-5" /> Yangi to‘y qo‘shish
    </Link>
  );
}
