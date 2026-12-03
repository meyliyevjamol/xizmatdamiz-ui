import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarClock, ChevronDown, ChevronRight, Download, ListChecks, PenLine, Send, UsersRound, Wallet, HeartHandshake } from "lucide-react";
import { db } from "@/lib/db";
import { getMembers, getWeddingFull, myBudget, siteUrl, toCardData } from "@/lib/queries";
import { can, otherSide, requireMember, SIDE_LABEL } from "@/lib/access";
import { formatCompact } from "@/lib/utils";
import { expenseTotal } from "@/lib/wedding-data";
import { categoryCounts, listVendors } from "@/lib/vendors";
import { Card } from "@/components/ui/card";
import { InvitationCard } from "@/components/invitation/card";
import { VendorCard } from "@/components/services/vendor-card";
import { CategoryPicker } from "@/components/services/category-picker";
import { WeddingSettings } from "@/components/cabinet/wedding-settings";

/** Wedding home: the invitation and its actions first, then services nearby, then everything else as one simple list. */
export default async function WeddingHome({ params }: PageProps<"/kabinet/[id]">) {
  const { id } = await params;
  const { member, user, wedding: raw } = await requireMember(id);
  const w = await getWeddingFull(id, member);
  if (!w) notFound();

  // services in the couple's district → region → anywhere
  const nearby = async () => {
    const f = { region: raw.region ?? undefined, district: raw.district ?? undefined };
    let rows = await listVendors(f, 8);
    let where = f.district ? `${f.district}` : f.region ?? "";
    if (!rows.length && f.district) {
      rows = await listVendors({ region: f.region }, 8);
      where = f.region ?? "";
    }
    if (!rows.length && f.region) {
      rows = await listVendors({}, 8);
      where = "";
    }
    return { rows, where };
  };

  const [members, openTasks, guestCount, vendors, counts] = await Promise.all([
    getMembers(id),
    db.task.count({ where: { weddingId: id, assigneeId: user.id, status: "TODO" } }),
    db.guest.count({ where: { weddingId: id } }),
    nearby(),
    categoryCounts({ region: raw.region ?? undefined }),
  ]);

  const base = `/kabinet/${id}`;
  const inv = w.invitation;
  const published = !!inv?.isPublished;
  const url = `${siteUrl()}/t/${w.slug}`;
  const shareText = `${w.groomName} va ${w.brideName}ning to‘yiga taklif etamiz! 💍`;
  const mine = w.expenses.filter((x) => x.payer !== otherSide(member.side));
  const planned = mine.reduce((s, x) => s + expenseTotal(x, w.guestCount), 0);
  const paid = mine.reduce((s, x) => s + x.paid, 0);
  const attending = w.rsvps.filter((r) => r.attending).reduce((s, r) => s + r.people, 0);
  const bazm = w.events.find((e) => e.kind === "bazm") ?? w.events[0];

  const rows = [
    { href: `${base}/mehmonlar`, icon: UsersRound, title: "Mehmonlar", sub: guestCount ? `${guestCount} ta mehmon · ${attending} kishi keladi` : attending ? `${attending} kishi “Kelaman” dedi` : "Ro‘yxat tuzing, har biriga ismli taklifnoma" },
    { href: `${base}/tadbirlar`, icon: CalendarClock, title: "To‘y dasturi va manzil", sub: bazm ? [bazm.time, bazm.placeName].filter(Boolean).join(" · ") || "Vaqt va joyni kiriting" : "Tadbirlarni qo‘shing" },
    { href: `${base}/xarajatlar`, icon: Wallet, title: "Byudjet", sub: planned ? `${formatCompact(planned)} so‘m reja · ${formatCompact(paid)} to‘landi` : "Xarajatlarni hisoblang" },
    { href: `${base}/vazifalar`, icon: ListChecks, title: "Vazifalar", sub: openTasks ? `${openTasks} ta vazifa sizda` : "Ishlarni oila a’zolariga taqsimlang", badge: openTasks },
    { href: `${base}/oila`, icon: HeartHandshake, title: "Oila", sub: members.length > 1 ? `${members.length} a’zo birga rejalashtirmoqda` : "Oila a’zolarini taklif qiling" },
  ];

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      {/* 1 · Invitation */}
      <Card className="overflow-hidden p-0">
        <div className="flex gap-4 p-4 sm:p-5">
          <Link href={`${base}/taklifnoma`} className="w-[96px] shrink-0 overflow-hidden rounded-[10px] shadow-[0_10px_24px_-14px_rgb(29_26_22/0.55)] ring-1 ring-black/5 sm:w-[120px]" aria-label="Taklifnomani ochish">
            <InvitationCard data={toCardData(w, inv ?? { headline: "Nikoh to‘yimizga taklif etamiz", message: "", hosts: null })} template={inv?.templateId ?? "naqsh"} side="front" ratio={148 / 210} />
          </Link>
          <div className="flex min-w-0 flex-1 flex-col">
            <div className="text-[12.5px] font-bold uppercase tracking-wider text-gold-600">Taklifnoma</div>
            <div className="mt-0.5 text-[19px] font-bold leading-snug">{published ? "Tayyor — mehmonlarga yuboring" : "Hali tayyor emas"}</div>
            <div className="mt-1 text-[13.5px] text-muted">
              {published ? `${inv?.viewsCount ?? 0} marta ochildi · ${attending} kishi keladi` : "Dizayn, matn va musiqani tanlang — 2 daqiqa"}
            </div>
            {published && (
              <Link href={`/t/${w.slug}`} target="_blank" className="mt-auto truncate pt-2 text-[13px] font-semibold text-brand">
                {url.replace(/^https?:\/\//, "")}
              </Link>
            )}
          </div>
        </div>
        {published ? (
          <div className="grid grid-cols-3 divide-x divide-line border-t border-line">
            <a href={`https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(shareText)}`} target="_blank" rel="noreferrer" className="flex h-14 flex-col items-center justify-center gap-0.5 text-[12.5px] font-bold text-brand active:bg-brand-50">
              <Send className="size-[18px]" /> Ulashish
            </a>
            <Link href={`${base}/taklifnoma`} className="flex h-14 flex-col items-center justify-center gap-0.5 text-[12.5px] font-bold text-ink-2 active:bg-line-2">
              <PenLine className="size-[18px]" /> Tahrirlash
            </Link>
            <Link href={`${base}/chop-etish`} className="flex h-14 flex-col items-center justify-center gap-0.5 text-[12.5px] font-bold text-ink-2 active:bg-line-2">
              <Download className="size-[18px]" /> PDF / rasm
            </Link>
          </div>
        ) : (
          <div className="border-t border-line p-3">
            <Link href={`${base}/taklifnoma`} className="flex h-12 items-center justify-center rounded-xl bg-brand text-[15px] font-bold text-white">
              Taklifnomani tayyorlash
            </Link>
          </div>
        )}
      </Card>

      {/* 2 · Services nearby */}
      <section>
        <div className="mb-2.5 flex items-end justify-between px-1">
          <div>
            <h2 className="text-[18px] font-bold leading-tight">Xizmatlar</h2>
            <div className="text-[13px] text-muted">{vendors.where ? `${vendors.where} bo‘yicha` : "Butun O‘zbekiston bo‘yicha"}</div>
          </div>
          <Link href={`${base}/xizmatlar`} className="text-[14px] font-semibold text-brand">Hammasi</Link>
        </div>
        <CategoryPicker value={null} counts={counts} hrefBase={`${base}/xizmatlar`} className="lg:grid-cols-6" />
        {vendors.rows.length > 0 ? (
          <div className="-mx-4 mt-3 flex snap-x gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:px-0">
            {vendors.rows.map((v) => (
              <div key={v.id} className="w-[230px] shrink-0 snap-start">
                <VendorCard v={v} />
              </div>
            ))}
          </div>
        ) : (
          <Link href={`${base}/xizmatlar`} className="mt-3 flex items-center gap-3 rounded-2xl border border-dashed border-line bg-surface px-4 py-4 text-[14px] text-muted">
            <span className="min-w-0 flex-1">Hududingizdagi to‘yxona, oshpaz, foto va boshqa xizmatlar shu yerda chiqadi.</span>
            <ChevronRight className="size-5 shrink-0 text-faint" />
          </Link>
        )}
      </section>

      {/* 3 · Everything else */}
      <Card className="divide-y divide-line-2 overflow-hidden p-0">
        {rows.map((r) => (
          <Link key={r.href} href={r.href} className="flex items-center gap-3.5 px-4 py-3.5 active:bg-paper">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand">
              <r.icon className="size-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[15.5px] font-bold">{r.title}</span>
              <span className="block truncate text-[13px] text-muted">{r.sub}</span>
            </span>
            {!!r.badge && <span className="grid h-6 min-w-6 place-items-center rounded-full bg-gold px-1.5 text-[12px] font-bold text-white tnum">{r.badge}</span>}
            <ChevronRight className="size-5 shrink-0 text-faint" />
          </Link>
        ))}
      </Card>

      {/* 4 · Wedding details (collapsed) */}
      <details id="sozlamalar" className="group rounded-2xl border border-line bg-surface shadow-soft [&_summary::-webkit-details-marker]:hidden" open={!w.weddingDate}>
        <summary className="flex cursor-pointer list-none items-center justify-between px-5 py-4">
          <span>
            <span className="block text-[16px] font-bold">To‘y ma’lumotlari</span>
            <span className="block text-[13px] text-muted">{w.weddingDate ? "Ismlar, sana, hudud, mehmonlar soni" : "Sanani belgilang"}</span>
          </span>
          <ChevronDown className="size-5 text-faint transition group-open:rotate-180" />
        </summary>
        <div className="border-t border-line p-5">
          <WeddingSettings
            id={w.id}
            canEditInfo={can.manageWedding(member)}
            canEditBudget={can.manageSide(member, member.side)}
            canDelete={can.deleteWedding(member)}
            canLeave={member.role !== "OWNER"}
            sideLabel={SIDE_LABEL[member.side].toLowerCase()}
            initial={{ groomName: w.groomName, brideName: w.brideName, weddingDate: w.weddingDate, guestCount: w.guestCount, budget: myBudget(w, member), region: raw.region, district: raw.district }}
          />
        </div>
      </details>
    </div>
  );
}
