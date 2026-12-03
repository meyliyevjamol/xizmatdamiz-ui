"use client";

import { useState, useTransition, type ReactNode } from "react";
import { Download, Lock, Trash2 } from "lucide-react";
import { deleteGift, deleteRsvp } from "@/app/actions/wedding";
import type { WeddingFull } from "@/lib/queries";
import { cn, formatNumber, formatSum } from "@/lib/utils";
import { Badge, Card, Empty } from "@/components/ui/card";
import { Button, buttonClass } from "@/components/ui/button";

export function GuestsBoard({ w, canSeeGifts, canManage }: { w: WeddingFull; canSeeGifts: boolean; canManage: boolean }) {
  const [tab, setTab] = useState<"rsvp" | "gifts">("rsvp");
  const [rsvps, setRsvps] = useState(w.rsvps);
  const [gifts, setGifts] = useState(w.gifts);
  const [, start] = useTransition();

  const attending = rsvps.filter((r) => r.attending);
  const people = attending.reduce((s, r) => s + r.people, 0);
  const groomSide = attending.filter((r) => r.side === "kuyov").reduce((s, r) => s + r.people, 0);
  const brideSide = attending.filter((r) => r.side === "kelin").reduce((s, r) => s + r.people, 0);
  const giftSum = gifts.reduce((s, g) => s + (g.amount ?? 0), 0);

  const exportCsv = () => {
    const rows =
      tab === "rsvp"
        ? [["Ism", "Telefon", "Javob", "Kishi", "Tomon", "Tilak", "Sana"], ...rsvps.map((r) => [r.guestName, r.phone ?? "", r.attending ? "Keladi" : "Kelmaydi", String(r.people), r.side ?? "", r.message ?? "", new Date(r.createdAt).toLocaleString("ru-RU")])]
        : [["Ism", "Summa", "Tilak", "Sana"], ...gifts.map((g) => [g.guestName, String(g.amount ?? ""), g.message ?? "", new Date(g.createdAt).toLocaleString("ru-RU")])];
    const csv = "﻿" + rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(";")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    a.download = tab === "rsvp" ? "mehmonlar.csv" : "toyona.csv";
    a.click();
  };

  return (
    <div className="flex flex-col gap-4">
      {/* one card, cells split by hairlines (the gap shows the line-2 background) */}
      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line-2 lg:grid-cols-4">
        <Stat label="Keladi" value={`${people} kishi`} sub={`${attending.length} ta javob · reja ${w.guestCount}`} />
        <Stat label="Kelolmaydi" value={String(rsvps.length - attending.length)} sub="javob" />
        <Stat
          label="Tomonlar"
          value={
            <>
              <span className="text-brand">{groomSide}</span> <span className="font-medium text-faint">/</span> <span className="text-rose">{brideSide}</span>
            </>
          }
          sub="kuyov / kelin"
        />
        {canSeeGifts ? (
          <Stat label="To‘yona" value={formatSum(giftSum)} sub={`${gifts.length} ta tilak`} />
        ) : (
          <Stat label="To‘yona" value={<Lock className="my-1 size-5 text-faint" aria-hidden />} sub="faqat kelin-kuyov va boshliqlar" />
        )}
      </div>

      <Card>
        <div className="flex items-center gap-2 border-b border-line-2 px-4 py-3 sm:px-6">
          <div className="no-scrollbar -my-1 flex min-w-0 flex-1 gap-1.5 overflow-x-auto py-1">
            {(
              [
                ["rsvp", `Javoblar (${rsvps.length})`],
                ["gifts", `To‘yona va tilaklar (${gifts.length})`],
              ] as const
            ).filter(([id]) => id === "rsvp" || canSeeGifts).map(([id, l]) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                aria-pressed={tab === id}
                className={cn(
                  "h-10 shrink-0 rounded-full border px-3.5 text-[13px] font-medium tnum transition-colors",
                  tab === id ? "border-ink bg-ink text-white" : "border-line bg-surface text-ink-2 hover:border-faint",
                )}
              >
                {l}
              </button>
            ))}
          </div>
          <Button variant="secondary" size="sm" className="h-10 shrink-0" onClick={exportCsv} aria-label="Excel" title="Excel">
            <Download /> <span className="hidden sm:inline">Excel</span>
          </Button>
        </div>

        {tab === "rsvp" ? (
          rsvps.length ? (
            <ul className="divide-y divide-line-2">
              {rsvps.map((r) => (
                <li key={r.id} className="flex items-start gap-3 px-4 py-3.5 sm:gap-4 sm:px-6">
                  <Avatar name={r.guestName} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                      <span className="text-[15px] font-medium">{r.guestName}</span>
                      {r.attending ? <Badge tone="ok" className="tnum">Keladi · {r.people} kishi</Badge> : <Badge tone="rose">Kelolmaydi</Badge>}
                      {r.side && (
                        <span className="inline-flex items-center gap-1.5 text-xs text-muted">
                          <span className={cn("size-1.5 rounded-full", r.side === "kuyov" ? "bg-brand" : "bg-rose")} />
                          {r.side === "kuyov" ? "Kuyov tomoni" : "Kelin tomoni"}
                        </span>
                      )}
                    </div>
                    {r.message && <p className="mt-1.5 text-sm leading-relaxed text-ink-2">“{r.message}”</p>}
                    <div className="mt-1 text-xs text-muted tnum">{new Date(r.createdAt).toLocaleString("ru-RU", { dateStyle: "short", timeStyle: "short" })}</div>
                  </div>
                  {canManage && <DelBtn onClick={() => { setRsvps((x) => x.filter((i) => i.id !== r.id)); start(() => deleteRsvp(r.id)); }} />}
                </li>
              ))}
            </ul>
          ) : (
            <Empty title="Hali javob yo‘q" className="border-0 py-12">
              Taklifnoma havolasini mehmonlarga yuboring — javoblar shu yerda paydo bo‘ladi.
            </Empty>
          )
        ) : gifts.length ? (
          <ul className="divide-y divide-line-2">
            {gifts.map((g) => (
              <li key={g.id} className="flex items-start gap-3 px-4 py-3.5 sm:gap-4 sm:px-6">
                <Avatar name={g.guestName} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                    <span className="text-[15px] font-medium">{g.guestName}</span>
                    {g.amount ? <span className="text-[15px] font-semibold tnum">{formatNumber(g.amount)} so‘m</span> : null}
                  </div>
                  {g.message && <p className="mt-1.5 text-sm leading-relaxed text-ink-2">“{g.message}”</p>}
                  <div className="mt-1 text-xs text-muted tnum">{new Date(g.createdAt).toLocaleString("ru-RU", { dateStyle: "short", timeStyle: "short" })}</div>
                </div>
                <DelBtn onClick={() => { setGifts((x) => x.filter((i) => i.id !== g.id)); start(() => deleteGift(g.id)); }} />
              </li>
            ))}
          </ul>
        ) : (
          <Empty title="Hali tilak yo‘q" className="border-0 py-12">
            Taklifnomada “To‘yona va tilaklar” bo‘limini yoqing va karta raqamingizni kiriting.
          </Empty>
        )}
      </Card>
    </div>
  );
}

function Stat({ label, value, sub }: { label: string; value: ReactNode; sub: string }) {
  return (
    <div className="bg-surface px-4 py-3.5 sm:px-6 sm:py-4">
      <div className="text-xl font-bold tracking-tight tnum">{value}</div>
      <div className="mt-0.5 text-[13px] font-medium text-ink-2">{label}</div>
      <div className="text-xs leading-snug text-muted">{sub}</div>
    </div>
  );
}

function Avatar({ name }: { name: string }) {
  return (
    <span className="grid size-10 shrink-0 place-items-center rounded-full bg-line-2 text-[13px] font-semibold text-ink-2">
      {name.split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase()}
    </span>
  );
}

function DelBtn({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={() => confirm("O‘chirilsinmi?") && onClick()}
      className={buttonClass("ghost", "icon", "-mr-2 shrink-0 text-faint hover:bg-rose-50 hover:text-rose")}
      aria-label="O‘chirish"
      title="O‘chirish"
    >
      <Trash2 />
    </button>
  );
}
