import { db } from "@/lib/db";
import { Panel, when } from "@/components/admin/ui";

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
  return (
    <Panel title={`Foydalanuvchilar · ${total}`}>
      <form className="border-b border-line p-3">
        <input name="q" defaultValue={query} placeholder="Ism yoki telefon bo‘yicha qidirish" className="h-11 w-full rounded-xl border border-line bg-paper px-3.5 text-[15px] outline-none focus:border-brand" />
      </form>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] text-[13.5px]">
          <thead className="bg-paper text-left text-[12px] uppercase tracking-wider text-muted">
            <tr>
              <th className="px-4 py-2.5">Ism</th>
              <th className="px-4 py-2.5">Aloqa</th>
              <th className="px-4 py-2.5">To‘y / taklifnoma</th>
              <th className="px-4 py-2.5 text-right">Kirishlar</th>
              <th className="px-4 py-2.5">Oxirgi kirish</th>
              <th className="px-4 py-2.5">Ro‘yxatdan o‘tgan</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {users.map((u) => (
              <tr key={u.id} className="align-top">
                <td className="px-4 py-3 font-semibold">{u.fullName}</td>
                <td className="px-4 py-3 text-muted">
                  {u.phone && <div>{u.phone}</div>}
                  {u.telegramId && <div className="text-[12px]">Telegram ✓</div>}
                </td>
                <td className="px-4 py-3">
                  {u.memberships.length ? (
                    u.memberships.map((m, i) => (
                      <div key={i}>
                        <a href={`/t/${m.wedding.slug}`} target="_blank" className="font-semibold hover:text-brand">{m.wedding.groomName} & {m.wedding.brideName}</a>
                        <span className="text-[12px] text-muted">
                          {" "}· {m.role === "OWNER" ? "egasi" : "a’zo"}
                          {m.wedding.invitation ? ` · ${m.wedding.invitation.isPublished ? "e’lon qilingan" : "qoralama"} · ${m.wedding.invitation.viewsCount} ochildi` : ""}
                        </span>
                      </div>
                    ))
                  ) : (
                    <span className="text-muted">—</span>
                  )}
                </td>
                <td className="px-4 py-3 text-right font-bold tnum">{u.visitCount}</td>
                <td className="px-4 py-3 text-muted">{when(u.lastSeenAt)}</td>
                <td className="px-4 py-3 text-muted">{when(u.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!users.length && <div className="px-5 py-10 text-center text-[14px] text-muted">Hech kim topilmadi</div>}
      </div>
    </Panel>
  );
}
