import Link from "next/link";

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center px-6 text-center">
      <div>
        <div className="font-script text-[64px] leading-none text-gold">Afsus…</div>
        <h1 className="mt-4 font-display text-[30px] font-semibold">Taklifnoma topilmadi</h1>
        <p className="mt-2 text-[14px] text-muted">Havola noto‘g‘ri yoki taklifnoma hali e’lon qilinmagan.</p>
        <Link href="/" className="mt-6 inline-block text-[14px] font-semibold text-brand hover:underline">
          Bosh sahifaga qaytish
        </Link>
      </div>
    </main>
  );
}
