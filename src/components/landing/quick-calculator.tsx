"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Send } from "lucide-react";
import { toast } from "sonner";
import { LEVELS, estimate, USD_RATE } from "@/lib/calc";
import { REGIONS } from "@/lib/wedding-data";
import { cn, formatNumber } from "@/lib/utils";
import { deliverDraft } from "@/lib/tg-client";
import { Button } from "@/components/ui/button";
import { Field, Select } from "@/components/ui/field";
import { CountUp } from "@/components/ui/motion";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeaderView } from "@/components/site-nav";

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
        toast.success("To‘liq smeta Telegram chatingizga yuborildi");
        router.push(next.replace(/taklifnoma$/, "xarajatlar"));
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Xatolik");
    } finally {
      setTimeout(() => setGoing(false), 1500);
    }
  }

  const cta = (
    <>
      {going ? <Loader2 className="animate-spin" /> : <Send />}
      To‘liq smetani Telegram’ga olish
    </>
  );

  return (
    <div className="flex min-h-dvh flex-col bg-surface">
      <SiteHeaderView loggedIn={loggedIn} botUsername={botUsername} />

      <main className="container-page flex-1 pb-10 pt-8 lg:pb-20 lg:pt-14">
        <h1 className="animate-rise text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl">To‘yingiz qanchaga tushadi?</h1>
        <p className="mt-3 max-w-lg animate-rise text-base leading-relaxed text-muted [animation-delay:90ms] sm:text-lg">Uchta savolga javob bering — taxminiy summa darhol chiqadi.</p>

        <div className="mt-8 grid animate-rise grid-cols-1 items-start gap-6 [animation-delay:180ms] lg:mt-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,440px)] lg:gap-12">
          {/* questions */}
          <section className="flex min-w-0 flex-col gap-8">
            <Field label="Hudud">
              <Select value={region} onChange={(e) => setRegion(e.target.value)} className="h-12">
                {REGIONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </Select>
            </Field>

            <div>
              <div className="flex items-baseline justify-between">
                <label className="text-[13px] font-medium text-ink-2" htmlFor="calc-guests">
                  Mehmonlar soni
                </label>
                <output htmlFor="calc-guests" className="text-2xl font-bold tracking-tight tnum">
                  {guests}
                </output>
              </div>
              <input id="calc-guests" type="range" min={100} max={1000} step={10} value={guests} onChange={(e) => setGuests(Number(e.target.value))} className="range-brand mt-3 h-2 w-full cursor-pointer" />
              <div className="mt-1.5 flex justify-between text-xs text-faint tnum">
                <span>100</span>
                <span>550</span>
                <span>1000</span>
              </div>
            </div>

            <div>
              <div className="text-[13px] font-medium text-ink-2">To‘y darajasi</div>
              <div className="mt-2 grid gap-2 sm:grid-cols-3" role="radiogroup" aria-label="To‘y darajasi">
                {LEVELS.map((l) => {
                  const on = level === l.id;
                  return (
                    <button
                      key={l.id}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      onClick={() => setLevel(l.id)}
                      className={cn("flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left transition-colors sm:flex-col sm:items-start sm:justify-start sm:gap-1", on ? "border-brand bg-brand-50" : "border-line hover:border-faint")}
                    >
                      <span className={cn("text-[15px] font-semibold", on && "text-brand")}>{l.label}</span>
                      <span className="text-right text-[13px] leading-snug text-muted sm:text-left">{l.hint}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* estimate */}
          <section className="rounded-2xl border border-line p-5 sm:p-6 lg:sticky lg:top-24" aria-live="polite">
            <div className="text-[13px] font-medium text-muted">Taxminiy jami</div>
            <div className="mt-1 flex flex-wrap items-baseline gap-x-2">
              <CountUp value={est.total} format={short} className="text-5xl font-bold tracking-tight tnum" />
              <span className="text-lg font-semibold text-muted">so‘m</span>
            </div>
            <div className="mt-1 text-sm text-muted tnum">
              <CountUp value={est.total} format={formatNumber} /> so‘m · ≈ $<CountUp value={est.usd} format={formatNumber} />
            </div>

            <div className="mt-6 flex h-2.5 gap-0.5 overflow-hidden rounded-full">
              {est.byCat.map((c) => (
                <span key={c.id} className="transition-[width] duration-500 ease-out" style={{ width: `${(c.sum / est.total) * 100}%`, background: c.color }} />
              ))}
            </div>
            <ul className="mt-4 divide-y divide-line-2">
              {est.byCat.map((c) => (
                <li key={c.id} className="flex items-center gap-2.5 py-2.5 text-[15px]">
                  <span className="size-2.5 shrink-0 rounded-full" style={{ background: c.color }} />
                  <span className="min-w-0 flex-1 truncate">{c.label}</span>
                  <span className="text-[13px] text-muted tnum">{Math.round((c.sum / est.total) * 100)}%</span>
                  <span className="w-20 text-right font-semibold tnum">{short(c.sum)}</span>
                </li>
              ))}
            </ul>

            <Button size="lg" onClick={go} disabled={going} className="mt-5 hidden w-full lg:inline-flex">
              {cta}
            </Button>
            <p className="mt-4 text-[13px] leading-relaxed text-muted">
              To‘liq smetada {est.rows.length} ta band bor — har birini o‘zingizga moslab o‘zgartirasiz. Narxlar 2026-yil o‘rtacha bozor narxlari asosida (1$ ≈ {formatNumber(USD_RATE)} so‘m).
            </p>
          </section>
        </div>
      </main>

      <SiteFooter botUsername={botUsername} className="pb-[calc(84px+env(safe-area-inset-bottom))] lg:pb-0" />

      {/* phones: the total and the action stay on screen while the answers change */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 px-4 pt-3 backdrop-blur-md lg:hidden" style={{ paddingBottom: "calc(12px + env(safe-area-inset-bottom))" }}>
        <div className="flex items-center gap-3">
          <div className="min-w-0 shrink-0">
            <div className="text-xs text-muted">Taxminiy jami</div>
            <div className="text-lg font-bold leading-tight tracking-tight tnum">
              <CountUp value={est.total} format={short} /> so‘m
            </div>
          </div>
          <Button size="lg" onClick={go} disabled={going} className="min-w-0 flex-1 px-4">
            {going ? <Loader2 className="animate-spin" /> : <Send />}
            <span className="truncate">Smetani olish</span>
          </Button>
        </div>
      </div>
    </div>
  );
}
