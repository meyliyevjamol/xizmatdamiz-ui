import { db } from "@/lib/db";
import { formatDate, formatNumber } from "@/lib/utils";
import { vendorCategory } from "@/lib/wedding-data";
import { Badge, Card, Empty, PageTitle } from "@/components/ui/card";
import { Table, Td, Th, when } from "@/components/admin/ui";

export default async function AdminLeads() {
  const leads = await db.vendorLead.findMany({ orderBy: { createdAt: "desc" }, take: 300, include: { vendor: { select: { name: true, category: true, slug: true } } } });

  type Row = (typeof leads)[number];
  const delivered = (l: Row) => <Badge tone={l.delivered ? "ok" : "rose"}>{l.delivered ? "Telegram’ga yetkazildi" : "Yetkazilmadi"}</Badge>;
  const phone = (l: Row) => l.phone && <a href={`tel:${l.phone}`} className="font-medium text-ink-2 tnum transition-colors hover:text-brand">{l.phone}</a>;
  const vendor = (l: Row) => <a href={`/xizmatlar/${l.vendor.slug}`} target="_blank" className="font-medium transition-colors hover:text-brand">{l.vendor.name}</a>;
  const details = (l: Row) => [l.guestCount ? `${formatNumber(l.guestCount)} mehmon` : "", l.region ?? ""].filter(Boolean).join(" · ");

  return (
    <>
      <PageTitle title={<>Zayavkalar <span className="font-medium text-faint tnum">{formatNumber(leads.length)}</span></>} />

      {leads.length ? (
        <Card className="overflow-hidden">
          <div className="hidden overflow-x-auto md:block">
            <Table>
              <thead>
                <tr>
                  <Th>Mijoz</Th>
                  <Th>Xizmat</Th>
                  <Th>To‘y</Th>
                  <Th>Izoh</Th>
                  <Th>Holat</Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line-2">
                {leads.map((l) => (
                  <tr key={l.id}>
                    <Td>
                      <div className="font-semibold">{l.name}</div>
                      {l.phone && <div className="text-[13px]">{phone(l)}</div>}
                    </Td>
                    <Td>
                      {vendor(l)}
                      <div className="text-[13px] text-muted">{vendorCategory(l.vendor.category).single}</div>
                    </Td>
                    <Td>
                      <div className="text-ink-2">{l.date ? formatDate(l.date) : <span className="text-faint">—</span>}</div>
                      {details(l) && <div className="text-[13px] text-muted">{details(l)}</div>}
                    </Td>
                    <Td className="text-[13px] leading-snug text-ink-2">{l.note || <span className="text-faint">—</span>}</Td>
                    <Td>
                      {delivered(l)}
                      <div className="mt-1 whitespace-nowrap text-[13px] text-muted">{when(l.createdAt)}</div>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </div>

          <ul className="divide-y divide-line-2 md:hidden">
            {leads.map((l) => (
              <li key={l.id} className="flex flex-col gap-1.5 px-4 py-3.5 text-sm">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="min-w-0 text-[15px] font-semibold">{l.name}</span>
                  <span className="shrink-0 text-xs text-muted">{when(l.createdAt)}</span>
                </div>
                <div>
                  {vendor(l)}
                  <span className="text-[13px] text-muted"> · {vendorCategory(l.vendor.category).single}</span>
                </div>
                <div className="text-[13px] leading-snug text-muted">
                  {phone(l)}
                  {l.date ? `${l.phone ? " · " : ""}to‘y ${formatDate(l.date)}` : ""}
                  {details(l) ? `${l.phone || l.date ? " · " : ""}${details(l)}` : ""}
                </div>
                {l.note && <p className="text-[13px] leading-snug text-ink-2">“{l.note}”</p>}
                <div>{delivered(l)}</div>
              </li>
            ))}
          </ul>
        </Card>
      ) : (
        <Empty title="Hali zayavka yo‘q" />
      )}
    </>
  );
}
