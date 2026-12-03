import { Search } from "lucide-react";
import { db } from "@/lib/db";
import { formatNumber } from "@/lib/utils";
import { Badge, Card, Empty, PageTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/field";
import { Table, Td, Th, when } from "@/components/admin/ui";

export default async function AdminUsers({ searchParams }: PageProps<"/admin/foydalanuvchilar">) {
  const { q } = await searchParams;
  const query = typeof q === "string" ? q.trim() : "";
  const users = await db.user.findMany({
    where: query ? { OR: [{ fullName: { contains: query, mode: "insensitive" } }, { phone: { contains: query } }] } : undefined,
    orderBy: { createdAt: "desc" },
    take: 300,
    select: {
      id: true,
      fullName: true,
      phone: true,
      telegramId: true,
      createdAt: true,
      lastSeenAt: true,
      visitCount: true,
      memberships: { select: { role: true, wedding: { select: { groomName: true, brideName: true, slug: true, invitation: { select: { isPublished: true, viewsCount: true } } } } } },
    },
  });
  const total = await db.user.count();

  const weddings = (u: (typeof users)[number]) =>
    u.memberships.map((m, i) => (
      <div key={i}>
        <a href={`/t/${m.wedding.slug}`} target="_blank" className="font-medium transition-colors hover:text-brand">{m.wedding.groomName} & {m.wedding.brideName}</a>
        <span className="text-[13px] text-muted">
          {" "}· {m.role === "OWNER" ? "egasi" : "a’zo"}
          {m.wedding.invitation ? ` · ${m.wedding.invitation.isPublished ? "e’lon qilingan" : "qoralama"} · ${m.wedding.invitation.viewsCount} ochildi` : ""}
        </span>
      </div>
    ));

  return (
    <>
      <PageTitle
        title={<>Foydalanuvchilar <span className="font-medium text-faint tnum">{formatNumber(total)}</span></>}
        action={
          <form className="relative w-full sm:w-80">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-faint" />
            <Input name="q" defaultValue={query} placeholder="Ism yoki telefon bo‘yicha qidirish" enterKeyHint="search" aria-label="Ism yoki telefon bo‘yicha qidirish" className="pl-10" />
          </form>
        }
      />

      {users.length ? (
        <Card className="overflow-hidden">
          <div className="hidden overflow-x-auto md:block">
            <Table>
              <thead>
                <tr>
                  <Th>Ism</Th>
                  <Th>Aloqa</Th>
                  <Th>To‘y / taklifnoma</Th>
                  <Th className="text-right">Kirishlar</Th>
                  <Th>Oxirgi kirish</Th>
                  <Th>Ro‘yxatdan o‘tgan</Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line-2">
                {users.map((u) => (
                  <tr key={u.id}>
                    <Td className="font-semibold">{u.fullName}</Td>
                    <Td className="text-ink-2">
                      {u.phone && <div className="tnum">{u.phone}</div>}
                      {u.telegramId && <Badge className={u.phone ? "mt-1" : undefined}>Telegram</Badge>}
                    </Td>
                    <Td>{u.memberships.length ? weddings(u) : <span className="text-faint">—</span>}</Td>
                    <Td className="text-right font-semibold tnum">{u.visitCount}</Td>
                    <Td className="text-muted">{when(u.lastSeenAt)}</Td>
                    <Td className="text-muted">{when(u.createdAt)}</Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </div>

          <ul className="divide-y divide-line-2 md:hidden">
            {users.map((u) => (
              <li key={u.id} className="flex flex-col gap-1.5 px-4 py-3.5 text-sm">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="min-w-0 text-[15px] font-semibold">{u.fullName}</span>
                  <span className="shrink-0 text-xs text-muted">{when(u.createdAt)}</span>
                </div>
                {(u.phone || u.telegramId) && (
                  <div className="flex flex-wrap items-center gap-2 text-ink-2">
                    {u.phone && <span className="tnum">{u.phone}</span>}
                    {u.telegramId && <Badge>Telegram</Badge>}
                  </div>
                )}
                {u.memberships.length > 0 && <div className="flex flex-col gap-0.5 leading-snug">{weddings(u)}</div>}
                <div className="text-xs text-muted">
                  Kirishlar: <span className="font-semibold text-ink-2 tnum">{u.visitCount}</span> · Oxirgi kirish: {when(u.lastSeenAt)}
                </div>
              </li>
            ))}
          </ul>
        </Card>
      ) : (
        <Empty title="Hech kim topilmadi" />
      )}
    </>
  );
}
