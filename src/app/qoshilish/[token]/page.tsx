import Link from "next/link";
import { CalendarDays, Users } from "lucide-react";
import { db } from "@/lib/db";
import { getUser } from "@/lib/auth";
import { ROLE_LABEL, SIDE_LABEL } from "@/lib/access";
import { formatDate } from "@/lib/utils";
import { Logo } from "@/components/brand";
import { JoinButton } from "@/components/cabinet/join-button";
import { TelegramLogin } from "@/components/telegram-login";

export const metadata = { title: "To‘yga qo‘shilish" };

export default async function JoinPage({ params }: PageProps<"/qoshilish/[token]">) {
  const { token } = await params;
  const inv = await db.weddingInvite.findUnique({
    where: { id: token },
    include: { wedding: { include: { _count: { select: { members: true } } } } },
  });
  const user = await getUser();
  const valid = inv && inv.expiresAt > new Date() && inv.uses < inv.maxUses;
  const kelin = inv?.side === "KELIN";

  return (
    <main className="bg-grain flex min-h-dvh flex-col items-center px-4 py-8">
      <Logo />
      <div className="mt-10 w-full max-w-[440px] overflow-hidden rounded-[28px] border border-line bg-surface shadow-lift">
        {!valid || !inv ? (
          <div className="p-8 text-center">
            <div className="font-script text-[56px] leading-none text-gold">Afsus…</div>
            <h1 className="mt-3 font-display text-[26px] font-semibold">Havola eskirgan</h1>
            <p className="mt-2 text-[14px] text-muted">Taklif havolasi muddati tugagan yoki ishlatib bo‘lingan. Sizni taklif qilgan odamdan yangisini so‘rang.</p>
            <Link href="/" className="mt-6 inline-block text-[14px] font-semibold text-brand hover:underline">Bosh sahifa</Link>
          </div>
        ) : (
          <>
            <div className={`px-7 pb-6 pt-8 text-center ${kelin ? "bg-rose-50/70" : "bg-brand-50/70"}`}>
              <div className={`text-[12px] font-bold uppercase tracking-[0.16em] ${kelin ? "text-rose" : "text-brand"}`}>Sizni taklif qilishdi</div>
              <h1 className="mt-3 font-display text-[40px] font-semibold leading-none tracking-tight">
                {inv.wedding.groomName} <span className="font-normal italic text-gold">&</span> {inv.wedding.brideName}
              </h1>
              <div className="mt-3 flex items-center justify-center gap-4 text-[13px] text-muted">
                <span className="inline-flex items-center gap-1.5"><CalendarDays className="size-4" />{inv.wedding.weddingDate ? formatDate(inv.wedding.weddingDate) : "Sana belgilanmagan"}</span>
                <span className="inline-flex items-center gap-1.5"><Users className="size-4" />{inv.wedding._count.members} a’zo</span>
              </div>
            </div>
            <div className="p-7">
              <dl className="grid grid-cols-2 gap-3 rounded-2xl bg-paper p-4 text-[13px]">
                <div><dt className="text-muted">Tomon</dt><dd className="font-bold">{SIDE_LABEL[inv.side]}</dd></div>
                <div><dt className="text-muted">Siz</dt><dd className="font-bold">{inv.isCouple ? (kelin ? "Kelin" : "Kuyov") : inv.relation ?? "A’zo"}</dd></div>
                <div className="col-span-2"><dt className="text-muted">Huquq</dt><dd className="font-bold">{ROLE_LABEL[inv.role]}</dd></div>
              </dl>
              <div className="mt-5">
                {user ? (
                  <>
                    <p className="mb-3 text-center text-[13px] text-muted">Siz <b className="text-ink">{user.fullName}</b> sifatida kirgansiz</p>
                    <JoinButton token={token} />
                  </>
                ) : (
                  <div className="flex flex-col gap-3">
                    <TelegramLogin next={`/qoshilish/${token}`} />
                    <Link href={`/kirish?next=/qoshilish/${token}`} className="text-center text-[13.5px] font-semibold text-brand hover:underline">
                      Telefon va parol bilan kirish
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
