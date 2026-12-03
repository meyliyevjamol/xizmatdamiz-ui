"use client";

import { useState, useTransition } from "react";
import { Download, Gift, MessageCircleHeart, Trash2, UserCheck, UserX, Users } from "lucide-react";
import { deleteGift, deleteRsvp } from "@/app/actions/wedding";
import type { WeddingFull } from "@/lib/queries";
import { cn, formatNumber, formatSum } from "@/lib/utils";
import { Card, Badge } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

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
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat icon={UserCheck} label="Keladi" value={`${people} kishi`} sub={`${attending.length} ta javob · reja ${w.guestCount}`} tone="ok" />
        <Stat icon={UserX} label="Kelolmaydi" value={String(rsvps.length - attending.length)} sub="javob" />
        <Stat icon={Users} label="Tomonlar" value={`${groomSide} / ${brideSide}`} sub="kuyov / kelin" />
        {canSeeGifts ? (
          <Stat icon={Gift} label="To‘yona" value={formatSum(giftSum)} sub={`${gifts.length} ta tilak`} tone="gold" />
        ) : (
          <Stat icon={Gift} label="To‘yona" value="🔒" sub="faqat kelin-kuyov va boshliqlar" />
        )}
      </div>

      <Card className="overflow-hidden">
        <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3 sm:px-6">
          <div className="flex rounded-xl bg-line-2 p-1">
            {(
              [
                ["rsvp", `Javoblar (${rsvps.length})`],
                ["gifts", `To‘yona va tilaklar (${gifts.length})`],
              ] as const
            ).filter(([id]) => id === "rsvp" || canSeeGifts).map(([id, l]) => (
              <button
                key={id}
                onClick={() => setTab(id)}
                className={cn("h-8 rounded-lg px-3 text-[13px] font-bold transition", tab === id ? "bg-surface shadow-soft" : "text-muted hover:text-ink")}
              >
                {l}
              </button>
            ))}
          </div>
          <Button variant="secondary" size="sm" onClick={exportCsv}>
            <Download /> <span className="hidden sm:inline">Excel</span>
          </Button>
        </div>

        {tab === "rsvp" ? (
          rsvps.length ? (
            <ul className="divide-y divide-line-2">
              {rsvps.map((r) => (
                <li key={r.id} className="group flex items-start gap-4 px-4 py-4 sm:px-6">
                  <Avatar name={r.guestName} tone={r.attending ? "ok" : "rose"} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[14px] font-bold">{r.guestName}</span>
                      {r.attending ? <Badge tone="ok">Keladi · {r.people} kishi</Badge> : <Badge tone="rose">Kelolmaydi</Badge>}
                      {r.side && <Badge>{r.side === "kuyov" ? "Kuyov tomoni" : "Kelin tomoni"}</Badge>}
                    </div>
                    {r.message && <p className="mt-1.5 text-[13.5px] italic text-ink-2">“{r.message}”</p>}
                    <div className="mt-1 text-[12px] text-faint">{new Date(r.createdAt).toLocaleString("ru-RU", { dateStyle: "short", timeStyle: "short" })}</div>
                  </div>
                  {canManage && <DelBtn onClick={() => { setRsvps((x) => x.filter((i) => i.id !== r.id)); start(() => deleteRsvp(r.id)); }} />}
                </li>
              ))}
            </ul>
          ) : (
            <Empty text="Hali javob yo‘q. Taklifnoma havolasini mehmonlarga yuboring — javoblar shu yerda paydo bo‘ladi." />
          )
        ) : gifts.length ? (
          <ul className="divide-y divide-line-2">
            {gifts.map((g) => (
              <li key={g.id} className="group flex items-start gap-4 px-4 py-4 sm:px-6">
                <Avatar name={g.guestName} tone="gold" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[14px] font-bold">{g.guestName}</span>
                    {g.amount ? <Badge tone="gold">{formatNumber(g.amount)} so‘m</Badge> : null}
                  </div>
                  {g.message && <p className="mt-1.5 text-[13.5px] italic text-ink-2">“{g.message}”</p>}
                  <div className="mt-1 text-[12px] text-faint">{new Date(g.createdAt).toLocaleString("ru-RU", { dateStyle: "short", timeStyle: "short" })}</div>
                </div>
                <DelBtn onClick={() => { setGifts((x) => x.filter((i) => i.id !== g.id)); start(() => deleteGift(g.id)); }} />
              </li>
            ))}
          </ul>
        ) : (
          <Empty text="Hali tilak yo‘q. Taklifnomada “To‘yona va tilaklar” bo‘limini yoqing va karta raqamingizni kiriting." />
        )}
      </Card>
    </div>
  );
}

function Stat({ icon: Icon, label, value, sub, tone }: { icon: typeof Gift; label: string; value: string; sub: string; tone?: "ok" | "gold" }) {
  return (
    <Card className="p-4 sm:p-5">
      <div className="flex items-center gap-2 text-[12.5px] font-semibold text-muted">
        <Icon className={cn("size-4", tone === "ok" && "text-ok", tone === "gold" && "text-gold")} /> {label}
      </div>
      <div className="mt-2 text-[20px] font-bold tracking-tight tnum">{value}</div>
      <div className="text-[12px] text-faint">{sub}</div>
    </Card>
  );
}

function Avatar({ name, tone }: { name: string; tone: "ok" | "rose" | "gold" }) {
  const cls = { ok: "bg-ok-50 text-ok", rose: "bg-rose-50 text-rose", gold: "bg-gold-50 text-gold-600" }[tone];
  return (
    <span className={cn("grid size-10 shrink-0 place-items-center rounded-full text-[13px] font-bold", cls)}>
      {name.split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase()}
    </span>
  );
}

function DelBtn({ onClick }: { onClick: () => void }) {
  return (
    <button
      onClick={() => confirm("O‘chirilsinmi?") && onClick()}
      className="grid size-8 place-items-center rounded-lg text-faint opacity-0 transition hover:bg-rose-50 hover:text-rose group-hover:opacity-100 max-sm:opacity-60"
      aria-label="O‘chirish"
    >
      <Trash2 className="size-4" />
    </button>
  );
}

function Empty({ text }: { text: string }) {
  return (
    <div className="flex flex-col items-center gap-3 px-6 py-14 text-center">
      <span className="grid size-12 place-items-center rounded-2xl bg-gold-50 text-gold ring-1 ring-gold-100">
        <MessageCircleHeart className="size-6" />
      </span>
      <p className="max-w-sm text-[13.5px] text-muted">{text}</p>
    </div>
  );
}
