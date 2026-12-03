import { db } from "@/lib/db";
import { formatDate, formatNumber } from "@/lib/utils";
import { vendorCategory } from "@/lib/wedding-data";
import { Panel, when } from "@/components/admin/ui";

export default async function AdminLeads() {
  const leads = await db.vendorLead.findMany({ orderBy: { createdAt: "desc" }, take: 300, include: { vendor: { select: { name: true, category: true, slug: true } } } });
  return (
    <Panel title={`Zayavkalar · ${leads.length}`}>
      <ul className="divide-y divide-line">
        {leads.map((l) => (
          <li key={l.id} className="flex flex-col gap-1 px-5 py-3.5 text-[14px] sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <div className="font-bold">
                {l.name} <span className="font-normal text-muted">→</span>{" "}
                <a href={`/xizmatlar/${l.vendor.slug}`} target="_blank" className="hover:text-brand">{l.vendor.name}</a>
                <span className="text-[12px] font-semibold text-muted"> · {vendorCategory(l.vendor.category).single}</span>
              </div>
              <div className="text-[13px] text-muted">
                {l.phone && <a href={`tel:${l.phone}`} className="font-semibold text-ink-2">{l.phone}</a>}
                {l.date ? ` · to‘y ${formatDate(l.date)}` : ""}
                {l.guestCount ? ` · ${formatNumber(l.guestCount)} mehmon` : ""}
                {l.region ? ` · ${l.region}` : ""}
              </div>
              {l.note && <div className="mt-0.5 text-[13px] italic text-ink-2">“{l.note}”</div>}
            </div>
            <div className="shrink-0 text-[12.5px] text-muted sm:text-right">
              {when(l.createdAt)}
              <div className={l.delivered ? "text-ok" : "text-rose"}>{l.delivered ? "Telegram’ga yetkazildi" : "Yetkazilmadi"}</div>
            </div>
          </li>
        ))}
        {!leads.length && <li className="px-5 py-10 text-center text-[14px] text-muted">Hali zayavka yo‘q</li>}
      </ul>
    </Panel>
  );
}
