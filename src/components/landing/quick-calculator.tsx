"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Loader2, Send } from "lucide-react";
import { toast } from "sonner";
import { LogoMark, Wordmark } from "@/components/brand";
import { LEVELS, estimate, USD_RATE } from "@/lib/calc";
import { REGIONS } from "@/lib/wedding-data";
import { cn, formatNumber } from "@/lib/utils";
import { deliverDraft } from "@/lib/tg-client";
import { SectionStrip } from "./site-extras";
import { useRouter } from "next/navigation";

function short(n: number) {
  if (n >= 1e9) return `${(n / 1e9).toFixed(n >= 1e10 ? 0 : 1).replace(".0", "")} mlrd`;
  if (n >= 1e6) return `${Math.round(n / 1e6)} mln`;
  return formatNumber(n);
}

export function QuickCalculator({ loggedIn, botUsername }: { loggedIn: boolean; botUsername: string }) {
  const router = useRouter();
  const [region, setRegion] = useState("Toshkent shahri");
  const [guests, setGuests] = useState(300);
  const [level, setLevel] = useState<string>("ortacha");
  const [going, setGoing] = useState(false);
  const est = estimate(region, guests, level);
  const big = est.byCat.filter((c) => c.id !== "boshqa");

  async function go() {
    setGoing(true);
    try {
      const r = await fetch("/api/draft", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ kind: "calc", go: true, region, guestCount: guests, level }),
      });
      const j = (await r.json()) as { bot?: string; code?: string; error?: string };
      if (!r.ok || !j.bot) throw new Error(j.error ?? "Xatolik");
      const next = await deliverDraft(j.code, j.bot);
      if (next) {
        toast.success("To‘liq smeta Telegram chatingizga yuborildi 📩");
        router.push(next.replace(/taklifnoma$/, "xarajatlar"));
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Xatolik");
    } finally {
      setTimeout(() => setGoing(false), 1500);
    }
  }

  return (
    <div className="min-h-dvh pb-[calc(100px+env(safe-area-inset-bottom))]">
      <header className="sticky top-0 z-40 border-b border-line/70 bg-paper/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-3xl items-center gap-2 px-4">
          <Link href="/" className="flex items-center gap-2">
            <LogoMark className="size-8" />
            <Wordmark size="sm" />
          </Link>
          <span className="flex-1" />
          <Link href="/" className="flex h-9 shrink-0 items-center gap-1 rounded-full px-2.5 text-[13.5px] font-semibold text-ink-2 hover:bg-line-2">
            <ArrowLeft className="size-4" /> <span className="hidden min-[400px]:inline">Taklifnoma</span>
          </Link>
          <Link href={loggedIn ? "/kabinet" : "/kirish"} className="flex h-9 shrink-0 items-center rounded-full border border-line bg-surface px-3.5 text-[13.5px] font-bold">
            {loggedIn ? "Kabinet" : "Kirish"}
          </Link>
        </div>
      </header>
      <SectionStrip botUsername={botUsername} loggedIn={loggedIn} active="/kalkulyator" />

      <main className="mx-auto flex max-w-3xl flex-col gap-5 px-4 pt-6">
        <div>
          <h1 className="font-display text-[34px] font-semibold leading-[1.05] tracking-tight sm:text-[44px]">To‘yingiz qanchaga tushadi?</h1>
          <p className="mt-1.5 text-[15px] text-muted">3 ta savol — taxminiy summa darhol chiqadi.</p>
        </div>

        {/* Result */}
        <section className="rounded-3xl bg-brand p-5 text-white shadow-[0_24px_50px_-24px_rgb(23_70_62/0.8)] sm:p-6">
          <div className="text-[13px] font-semibold uppercase tracking-[0.14em] text-white/70">Taxminiy jami</div>
          <div className="mt-1 flex flex-wrap items-baseline gap-x-3">
            <span className="font-display text-[46px] font-semibold leading-none tnum sm:text-[56px]">{short(est.total)}</span>
            <span className="text-[17px] font-semibold text-white/80">so‘m</span>
          </div>
          <div className="mt-1 text-[14px] text-white/70 tnum">≈ ${formatNumber(est.usd)} · {formatNumber(est.total)} so‘m</div>
          <div className="mt-5 flex h-3 overflow-hidden rounded-full bg-white/15">
            {est.byCat.map((c) => (
              <span key={c.id} style={{ width: `${(c.sum / est.total) * 100}%`, background: c.id === "boshqa" ? "rgb(255 255 255 / .35)" : c.color === "#17463e" ? "#7fc4b3" : c.color }} />
            ))}
          </div>
          <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3">
            {big.map((c) => (
              <div key={c.id} className="min-w-0">
                <div className="flex items-center gap-1.5 text-[12.5px] text-white/75">
                  <span className="size-2.5 shrink-0 rounded-full" style={{ background: c.color === "#17463e" ? "#7fc4b3" : c.color }} />
                  <span className="truncate">{c.label}</span>
                </div>
                <div className="text-[17px] font-bold tnum">
                  {short(c.sum)} <span className="text-[12.5px] font-semibold text-white/60">· {Math.round((c.sum / est.total) * 100)}%</span>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-3 text-[12.5px] text-white/60">+ sep, uzuklar, sarpo va boshqalar: {short(est.byCat.find((c) => c.id === "boshqa")!.sum)}</div>
        </section>

        {/* Inputs */}
        <section className="rounded-3xl border border-line bg-surface p-5">
          <label className="text-[13.5px] font-bold text-ink-2" htmlFor="calc-region">Hudud</label>
          <select id="calc-region" value={region} onChange={(e) => setRegion(e.target.value)} className="mt-2 h-12 w-full rounded-xl border border-line bg-paper px-3 text-[16px] font-semibold outline-none focus:border-brand">
            {REGIONS.map((r) => (
              <option key={r} value={r}>{r}</option>
            ))}
          </select>

          <div className="mt-6 flex items-baseline justify-between">
            <label className="text-[13.5px] font-bold text-ink-2" htmlFor="calc-guests">Mehmonlar soni</label>
            <span className="font-display text-[28px] font-semibold leading-none tnum">{guests}</span>
          </div>
          <input
            id="calc-guests"
            type="range"
            min={100}
            max={1000}
            step={10}
            value={guests}
            onChange={(e) => setGuests(Number(e.target.value))}
            className="mt-3 h-2 w-full cursor-pointer accent-[#17463e]"
          />
          <div className="mt-1 flex justify-between text-[12px] text-faint">
            <span>100</span>
            <span>500</span>
            <span>1000</span>
          </div>

          <div className="mt-6 text-[13.5px] font-bold text-ink-2">To‘y darajasi</div>
          <div className="mt-2 grid grid-cols-3 gap-2">
            {LEVELS.map((l) => (
              <button
                key={l.id}
                type="button"
                onClick={() => setLevel(l.id)}
                className={cn("flex min-h-[76px] flex-col items-center justify-center rounded-2xl px-2 text-center ring-1 transition active:scale-[0.98]", level === l.id ? "bg-brand-50 ring-2 ring-brand" : "bg-paper ring-line")}
              >
                <span className="text-[15px] font-bold">{l.label}</span>
                <span className="mt-0.5 text-[11.5px] leading-tight text-muted">{l.hint}</span>
              </button>
            ))}
          </div>
        </section>

        <p className="text-center text-[12.5px] leading-relaxed text-muted">
          Narxlar 2026-yil o‘rtacha bozor narxlari asosida taxminiy hisoblangan (1$ ≈ {formatNumber(USD_RATE)} so‘m). To‘liq smetada har bir bandni o‘zingizga moslab o‘zgartirasiz.
        </p>
      </main>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line/70 bg-paper/95 px-4 pt-3 backdrop-blur" style={{ paddingBottom: "calc(12px + env(safe-area-inset-bottom))" }}>
        <div className="mx-auto max-w-3xl">
          <button
            type="button"
            onClick={go}
            disabled={going}
            className="flex min-h-14 w-full items-center justify-center gap-2.5 rounded-2xl bg-brand px-5 text-[15.5px] font-bold text-white shadow-[0_14px_30px_-14px_rgb(23_70_62/0.8)] transition hover:bg-brand-700 active:scale-[0.98] disabled:opacity-70"
          >
            {going ? <Loader2 className="size-5 animate-spin" /> : <Send className="size-5" />}
            <span className="flex flex-col items-start leading-tight">
              <span>To‘liq smetani Telegram’ga olish</span>
              <span className="text-[12px] font-semibold text-white/75">{est.rows.length} ta band · bepul</span>
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
