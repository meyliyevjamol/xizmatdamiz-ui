"use client";

import { useActionState, useState } from "react";
import { ArrowLeft, ArrowRight, Check, Loader2, Sparkles } from "lucide-react";
import { createWedding, type FormState } from "@/app/actions/wedding";
import { cn } from "@/lib/utils";
import { JOURNEY } from "@/lib/journey";
import { REGIONS, WHO_OPTIONS } from "@/lib/wedding-data";
import { districtsOf, placeLabel } from "@/lib/districts";
import { DatePicker } from "@/components/ui/date-picker";
import { Input } from "@/components/ui/field";
import { Button } from "@/components/ui/button";

const GUESTS = [100, 200, 300, 400, 500, 700, 1000];
const STEPS = 6;

export function OnboardingWizard({ firstName }: { firstName: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(createWedding, undefined);
  const [step, setStep] = useState(0);
  const [a, setA] = useState({
    who: "",
    stage: "",
    date: "",
    noDate: false,
    region: "",
    district: "",
    guests: 0,
    groom: "",
    bride: "",
  });
  const next = () => setStep((s) => Math.min(STEPS - 1, s + 1));
  const pick = (patch: Partial<typeof a>) => {
    setA((x) => ({ ...x, ...patch }));
    setTimeout(next, 180);
  };
  const who = WHO_OPTIONS.find((w) => w.id === a.who);

  return (
    <form action={action} className="mx-auto flex min-h-[calc(100dvh-140px)] w-full max-w-md flex-col">
      {/* hidden answers */}
      <input type="hidden" name="who" value={a.who} />
      <input type="hidden" name="stage" value={a.stage} />
      <input type="hidden" name="weddingDate" value={a.noDate ? "" : a.date} />
      <input type="hidden" name="region" value={a.region} />
      <input type="hidden" name="district" value={a.district} />
      <input type="hidden" name="guestCount" value={a.guests || 300} />
      <input type="hidden" name="budget" value="0" />

      {/* progress */}
      <div className="flex items-center gap-3">
        {step > 0 ? (
          <button type="button" onClick={() => setStep(step - 1)} className="grid size-10 shrink-0 place-items-center rounded-full bg-line-2 text-ink-2" aria-label="Orqaga">
            <ArrowLeft className="size-5" />
          </button>
        ) : (
          <span className="size-10 shrink-0" />
        )}
        <div className="flex flex-1 gap-1.5">
          {Array.from({ length: STEPS }).map((_, i) => (
            <span key={i} className={cn("h-1.5 flex-1 rounded-full transition", i <= step ? "bg-brand" : "bg-line")} />
          ))}
        </div>
        <span className="w-10 shrink-0 text-right text-[13px] font-bold text-muted tnum">{step + 1}/{STEPS}</span>
      </div>

      <div key={step} className="mt-8 flex flex-1 flex-col animate-fade-up">
        {step === 0 && (
          <>
            <Q title={`Assalomu alaykum, ${firstName}!`} sub="Bir daqiqada sizga mos reja tuzamiz. Avval — to‘yda siz kimsiz?" />
            <div className="grid grid-cols-2 gap-2.5">
              {WHO_OPTIONS.map((w) => (
                <Opt key={w.id} active={a.who === w.id} onClick={() => pick({ who: w.id })} tone={w.side === "KELIN" ? "rose" : "brand"}>
                  {w.label}
                </Opt>
              ))}
            </div>
          </>
        )}

        {step === 1 && (
          <>
            <Q title="Hozir qaysi bosqichdasiz?" sub="Shunga qarab keyingi ishlaringizni ko‘rsatamiz." />
            <div className="flex flex-col gap-2.5">
              {JOURNEY.map((s, i) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => pick({ stage: s.id })}
                  className={cn(
                    "flex items-center gap-3.5 rounded-2xl border-2 p-3.5 text-left transition active:scale-[0.99]",
                    a.stage === s.id ? "border-brand bg-brand-50" : "border-line bg-surface",
                  )}
                >
                  <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-paper text-[22px]">{s.emoji}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[15.5px] font-bold leading-snug">{s.question}</span>
                    <span className="block text-[13px] text-muted">{i + 1}-bosqich · {s.hint}</span>
                  </span>
                </button>
              ))}
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <Q title="To‘y qachon?" sub="Aniq bo‘lmasa — keyin qo‘shasiz." />
            <DatePicker value={a.date} onChange={(d) => setA({ ...a, date: d, noDate: false })} minToday inline placeholder="Sanani tanlang" />
            <div className="mt-auto flex flex-col gap-2 pt-6">
              <Button type="button" size="lg" onClick={next} disabled={!a.date}>
                Davom etish <ArrowRight />
              </Button>
              <Button type="button" size="lg" variant="ghost" onClick={() => pick({ noDate: true, date: "" })}>
                Hali aniq emas
              </Button>
            </div>
          </>
        )}

        {step === 3 && (
          <>
            <Q title="To‘y qayerda bo‘ladi?" sub="Shu hududdagi xizmatlarni tavsiya qilamiz." />
{!a.region ? (              <div className="grid grid-cols-2 gap-2">                {REGIONS.map((r) => (                  <Opt key={r} active={false} onClick={() => setA((x) => ({ ...x, region: r, district: "" }))} small>                    {r}                  </Opt>                ))}              </div>            ) : (              <>                <button type="button" onClick={() => setA((x) => ({ ...x, region: "", district: "" }))} className="mb-3 flex items-center gap-1.5 self-start rounded-full bg-brand-50 px-3.5 py-2 text-[14px] font-bold text-brand">                  <Check className="size-4" /> {a.region} · o‘zgartirish                </button>                <div className="mb-2 text-[14px] font-semibold text-muted">Tuman yoki shahar:</div>                <div className="grid grid-cols-2 gap-2">                  {districtsOf(a.region).map((d) => (                    <Opt key={d} active={a.district === d} onClick={() => pick({ district: d })} small>                      {d}                    </Opt>                  ))}                </div>                <button type="button" onClick={next} className="mt-3 py-2 text-center text-[14px] font-semibold text-muted">Tumanni keyin tanlayman →</button>              </>            )}
          </>
        )}

        {step === 4 && (
          <>
            <Q title="Taxminan nechta mehmon?" sub="To‘yxona va osh xarajati shunga qarab hisoblanadi." />
            <div className="grid grid-cols-3 gap-2.5">
              {GUESTS.map((g) => (
                <Opt key={g} active={a.guests === g} onClick={() => pick({ guests: g })}>
                  <span className="text-[20px] font-extrabold tnum">{g === 1000 ? "1000+" : g}</span>
                </Opt>
              ))}
            </div>
          </>
        )}

        {step === 5 && (
          <>
            <Q title="Kelin va kuyovning ismlari" sub="Taklifnoma va reja shu ismlar bilan tayyorlanadi." />
            <div className="flex flex-col gap-3">
              <Input name="groomName" value={a.groom} onChange={(e) => setA({ ...a, groom: e.target.value })} placeholder="Kuyovning ismi" className="h-14 text-[17px]" required />
              <Input name="brideName" value={a.bride} onChange={(e) => setA({ ...a, bride: e.target.value })} placeholder="Kelinning ismi" className="h-14 text-[17px]" required />
            </div>
            {state?.error && <p className="mt-3 text-[14px] font-semibold text-rose">{state.error}</p>}
            <div className="mt-6 rounded-2xl bg-paper p-4 text-[14px] text-ink-2 ring-1 ring-line">
              <div className="mb-2 font-bold">Sizning javoblaringiz</div>
              <Summary label="Siz" value={who?.label} />
              <Summary label="Bosqich" value={JOURNEY.find((s) => s.id === a.stage)?.title} />
              <Summary label="Sana" value={a.noDate || !a.date ? "Hali aniq emas" : a.date.split("-").reverse().join(".")} />
              <Summary label="Hudud" value={placeLabel(a.region, a.district) || "—"} />
              <Summary label="Mehmonlar" value={a.guests ? `${a.guests} kishi` : "—"} />
            </div>
            <div className="mt-auto pt-6">
              <Button type="submit" size="lg" className="w-full" disabled={pending || a.groom.trim().length < 2 || a.bride.trim().length < 2 || !a.who}>
                {pending ? <Loader2 className="animate-spin" /> : <Sparkles />} Rejamni tuzish
              </Button>
            </div>
          </>
        )}
      </div>
    </form>
  );
}

function Q({ title, sub }: { title: string; sub: string }) {
  return (
    <div className="mb-6">
      <h1 className="font-display text-[32px] font-semibold leading-[1.1] tracking-tight">{title}</h1>
      <p className="mt-2 text-[15.5px] text-muted">{sub}</p>
    </div>
  );
}

function Opt({ active, onClick, children, tone = "brand", small }: { active: boolean; onClick: () => void; children: React.ReactNode; tone?: "brand" | "rose"; small?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "relative flex items-center justify-center rounded-2xl border-2 px-3 text-center font-bold leading-tight transition active:scale-[0.98]",
        small ? "min-h-14 text-[14px]" : "min-h-16 text-[15.5px]",
        active ? (tone === "rose" ? "border-rose bg-rose-50 text-rose" : "border-brand bg-brand-50 text-brand") : "border-line bg-surface text-ink",
      )}
    >
      {children}
      {active && <Check className="absolute right-2 top-2 size-4" />}
    </button>
  );
}

function Summary({ label, value }: { label: string; value?: string }) {
  return (
    <div className="flex justify-between gap-3 py-0.5">
      <span className="text-muted">{label}</span>
      <span className="text-right font-semibold">{value ?? "—"}</span>
    </div>
  );
}
