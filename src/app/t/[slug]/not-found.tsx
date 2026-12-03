import Link from "next/link";
import { buttonClass } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center bg-surface px-6 text-center">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Taklifnoma topilmadi</h1>
        <p className="mt-2 text-[15px] text-muted">Havola noto‘g‘ri yoki taklifnoma hali e’lon qilinmagan.</p>
        <Link href="/" className={buttonClass("secondary", "md", "mt-6")}>
          Bosh sahifaga qaytish
        </Link>
      </div>
    </main>
  );
}
