import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarClock, ChevronDown, ChevronRight, Download, ListChecks, PenLine, Send, UsersRound, Wallet, HeartHandshake } from "lucide-react";
import { db } from "@/lib/db";
import { getMembers, getWeddingFull, myBudget, siteUrl, toCardData } from "@/lib/queries";
import { can, otherSide, requireMember, SIDE_LABEL } from "@/lib/access";
import { formatCompact } from "@/lib/utils";
import { expenseTotal } from "@/lib/wedding-data";
import { categoryCounts, listVendors } from "@/lib/vendors";
import { buttonClass } from "@/components/ui/button";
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
  const shareText = `${w.groomName} va ${w.brideName}ning to‘yiga taklif etamiz!`;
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
    // phones: one column in reading order (invitation → services → sections → details); desktop: services move to the second column
    <div className="flex flex-col gap-6 lg:grid lg:grid-cols-2 lg:items-start lg:gap-8">
      <h1 className="sr-only">To‘y — umumiy ko‘rinish</h1>
      <div className="contents lg:flex lg:flex-col lg:gap-6">
        {/* 1 · Invitation */}
        <section className="order-1 overflow-hidden rounded-2xl border border-line bg-surface">
          <div className="flex gap-4 p-4 sm:gap-5 sm:p-5">
            <Link href={`${base}/taklifnoma`} className="w-24 shrink-0 self-start overflow-hidden rounded-lg border border-line sm:w-32" aria-label="Taklifnomani ochish">
              <InvitationCard data={toCardData(w, inv ?? { headline: "Nikoh to‘yimizga taklif etamiz", message: "", hosts: null })} template={inv?.templateId ?? "naqsh"} side="front" ratio={148 / 210} />
            </Link>
            <div className="flex min-w-0 flex-1 flex-col">
              <div className="text-[13px] font-medium text-muted">Taklifnoma</div>
              <h2 className="mt-1 text-lg font-semibold leading-snug sm:text-xl">{published ? "Tayyor — mehmonlarga yuboring" : "Hali tayyor emas"}</h2>
              <p className="mt-1 text-sm text-muted">{published ? `${inv?.viewsCount ?? 0} marta ochildi · ${attending} kishi keladi` : "Dizayn, matn va musiqani tanlang — 2 daqiqa"}</p>
              {published && (
                <Link href={`/t/${w.slug}`} target="_blank" className="mt-auto truncate pt-3 text-sm font-medium text-brand hover:underline">
                  {url.replace(/^https?:\/\//, "")}
                </Link>
              )}
            </div>
          </div>
          {published ? (
            <div className="grid grid-cols-3 divide-x divide-line border-t border-line">
              <a href={`https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(shareText)}`} target="_blank" rel="noreferrer" className="flex h-12 items-center justify-center gap-2 text-sm font-semibold text-brand transition-colors hover:bg-brand-50">
                <Send className="size-[18px]" /> Ulashish
              </a>
              <Link href={`${base}/taklifnoma`} className="flex h-12 items-center justify-center gap-2 text-sm font-medium text-ink-2 transition-colors hover:bg-line-2">
                <PenLine className="size-[18px]" /> Tahrirlash
              </Link>
              <Link href={`${base}/chop-etish`} className="flex h-12 items-center justify-center gap-2 text-sm font-medium text-ink-2 transition-colors hover:bg-line-2">
                <Download className="size-[18px]" /> <span className="sm:hidden">PDF</span>
                <span className="hidden sm:inline">PDF / rasm</span>
              </Link>
            </div>
          ) : (
            <div className="border-t border-line p-3">
              <Link href={`${base}/taklifnoma`} className={buttonClass("primary", "lg", "w-full")}>
                Taklifnomani tayyorlash
              </Link>
            </div>
          )}
        </section>

        {/* 3 · Everything else */}
        <nav className="order-3 divide-y divide-line-2 overflow-hidden rounded-2xl border border-line bg-surface" aria-label="To‘y bo‘limlari">
          {rows.map((r) => (
            <Link key={r.href} href={r.href} className="flex items-center gap-3.5 px-4 py-3.5 transition-colors hover:bg-paper sm:px-5">
              <r.icon className="size-5 shrink-0 text-muted" />
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-semibold">{r.title}</span>
                <span className="block truncate text-[13px] text-muted">{r.sub}</span>
              </span>
              {!!r.badge && <span className="grid h-6 min-w-6 place-items-center rounded-full bg-brand px-1.5 text-xs font-semibold text-white tnum">{r.badge}</span>}
              <ChevronRight className="size-5 shrink-0 text-faint" />
            </Link>
          ))}
        </nav>

        {/* 4 · Wedding details (collapsed) */}
        <details id="sozlamalar" className="group order-4 rounded-2xl border border-line bg-surface [&_summary::-webkit-details-marker]:hidden" open={!w.weddingDate}>
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-4 sm:px-5">
            <span>
              <span className="block text-[15px] font-semibold">To‘y ma’lumotlari</span>
              <span className="block text-[13px] text-muted">{w.weddingDate ? "Ismlar, sana, hudud, mehmonlar soni" : "Sanani belgilang"}</span>
            </span>
            <ChevronDown className="size-5 shrink-0 text-faint transition-transform group-open:rotate-180" />
          </summary>
          <div className="border-t border-line p-4 sm:p-5">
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

      {/* 2 · Services nearby */}
      <section className="order-2 min-w-0">
        <div className="mb-3 flex items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold leading-tight">Xizmatlar</h2>
            <div className="mt-0.5 text-[13px] text-muted">{vendors.where ? `${vendors.where} bo‘yicha` : "Butun O‘zbekiston bo‘yicha"}</div>
          </div>
          <Link href={`${base}/xizmatlar`} className="text-sm font-medium text-brand hover:underline">
            Hammasi
          </Link>
        </div>
        {/* phones: one scrolling row, so the list below stays within reach */}
        <CategoryPicker value={null} counts={counts} hrefBase={`${base}/xizmatlar`} className="no-scrollbar -mx-4 flex-nowrap overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0" />
        {vendors.rows.length > 0 ? (
          <div className="no-scrollbar -mx-4 mt-5 flex snap-x gap-4 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0 lg:grid lg:grid-cols-2 lg:gap-x-5 lg:gap-y-6 lg:overflow-visible lg:pb-0 lg:[&>*:nth-child(n+5)]:hidden">
            {vendors.rows.map((v) => (
              <div key={v.id} className="w-56 shrink-0 snap-start lg:w-auto">
                <VendorCard v={v} />
              </div>
            ))}
          </div>
        ) : (
          <Link href={`${base}/xizmatlar`} className="mt-4 flex items-center gap-3 rounded-2xl border border-dashed border-line px-4 py-4 text-sm text-muted transition-colors hover:border-faint">
            <span className="min-w-0 flex-1">Hududingizdagi to‘yxona, oshpaz, foto va boshqa xizmatlar shu yerda chiqadi.</span>
            <ChevronRight className="size-5 shrink-0 text-faint" />
          </Link>
        )}
      </section>
    </div>
  );
}
