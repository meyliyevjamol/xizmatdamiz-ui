import Link from "next/link";
import { db } from "@/lib/db";
import { getUser } from "@/lib/auth";
import { ROLE_LABEL, SIDE_LABEL } from "@/lib/access";
import { formatDate } from "@/lib/utils";
import { Logo } from "@/components/brand";
import { Badge } from "@/components/ui/card";
import { buttonClass } from "@/components/ui/button";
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
    <main className="flex min-h-dvh flex-col items-center px-4 py-8 sm:py-14">
      <Logo />
      <div className="mt-8 w-full max-w-md rounded-2xl border border-line bg-surface p-6 sm:mt-10 sm:p-8">
        {!valid || !inv ? (
          <div className="text-center">
            <h1 className="text-2xl font-bold tracking-tight">Havola eskirgan</h1>
            <p className="mt-2 text-[15px] leading-relaxed text-muted">Taklif havolasi muddati tugagan yoki ishlatib bo‘lingan. Sizni taklif qilgan odamdan yangisini so‘rang.</p>
            <Link href="/" className={buttonClass("secondary", "md", "mt-6")}>
              Bosh sahifa
            </Link>
          </div>
        ) : (
          <>
            <Badge tone={kelin ? "rose" : "brand"}>Sizni taklif qilishdi</Badge>
            <h1 className="mt-3 text-3xl font-bold leading-tight tracking-tight">
              {inv.wedding.groomName} <span className="font-normal text-faint">&</span> {inv.wedding.brideName}
            </h1>
            <p className="mt-2 text-sm text-muted">
              {inv.wedding.weddingDate ? formatDate(inv.wedding.weddingDate) : "Sana belgilanmagan"} · {inv.wedding._count.members} a’zo
            </p>

            <dl className="mt-6 divide-y divide-line-2 border-y border-line-2 text-sm">
              <Row label="Tomon" value={SIDE_LABEL[inv.side]} />
              <Row label="Siz" value={inv.isCouple ? (kelin ? "Kelin" : "Kuyov") : inv.relation ?? "A’zo"} />
              <Row label="Huquq" value={ROLE_LABEL[inv.role]} />
            </dl>

            <div className="mt-6">
              {user ? (
                <>
                  <p className="mb-3 text-center text-[13px] text-muted">
                    Siz <span className="font-semibold text-ink">{user.fullName}</span> sifatida kirgansiz
                  </p>
                  <JoinButton token={token} />
                </>
              ) : (
                <div className="flex flex-col gap-3">
                  <TelegramLogin next={`/qoshilish/${token}`} />
                  <Link href={`/kirish?next=/qoshilish/${token}`} className={buttonClass("ghost", "md")}>
                    Telefon va parol bilan kirish
                  </Link>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </main>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4 py-3">
      <dt className="text-muted">{label}</dt>
      <dd className="text-right font-medium">{value}</dd>
    </div>
  );
}
