"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Calculator, Check, ChevronRight, ClipboardList, Loader2, PenLine, RotateCcw, Send, Store, Type, UserPlus, Users } from "lucide-react";
import { toast } from "sonner";
import { LogoMark, Wordmark } from "@/components/brand";
import { InvitationCard } from "@/components/invitation/card";
import { THEME_LIST, getTheme } from "@/components/invitation/templates";
import { FontGrid, HEADLINES, MESSAGE_PRESETS, MusicPicker, PhotoPicker, TemplateGrid, TextPanel, coupleHosts, type HostMode } from "@/components/invitation/pickers";
import type { CardData } from "@/components/invitation/types";
import { DatePicker } from "@/components/ui/date-picker";
import { TimePicker } from "@/components/ui/time-picker";
import { Field, Input } from "@/components/ui/field";
import { RegionDistrict } from "@/components/ui/region-select";
import { Sheet } from "@/components/ui/sheet";
import { VendorCard } from "@/components/services/vendor-card";
import type { VendorCardData } from "@/lib/vendors";
import { placeLabel } from "@/lib/districts";
import { cn } from "@/lib/utils";
import { deliverDraft, inMiniApp } from "@/lib/tg-client";
import { SiteMenu } from "./site-extras";
import { HeroCarousel, type HeroTemplate } from "./hero-carousel";

const HERO_TEMPLATES: HeroTemplate[] = THEME_LIST.map((t) => ({ id: t.id, name: t.name, tagline: t.tagline, bg: t.bg }));

type Draft = {
  code: string | null;
  groomName: string;
  brideName: string;
  weddingDate: string;
  noDate: boolean;
  eventTime: string;
  venueKind?: VenueKind;
  venueName: string;
  venueAddress: string;
  region: string;
  district: string;
  templateId: string;
  fontId: string;
  headline: string;
  message: string;
  hosts: string;
  hostsMode: HostMode;
  photoUrl: string | null;
  musicTrack: string | null;
};

type VenueKind = "hall" | "home" | "other";
const VENUE_KINDS: { id: VenueKind; label: string }[] = [
  { id: "hall", label: "To‘yxonada" },
  { id: "home", label: "Uyda" },
  { id: "other", label: "Boshqa joy" },
];

const EMPTY: Draft = {
  code: null,
  groomName: "",
  brideName: "",
  weddingDate: "",
  noDate: false,
  eventTime: "18:00",
  venueKind: "hall",
  venueName: "",
  venueAddress: "",
  region: "",
  district: "",
  templateId: "naqsh",
  fontId: "auto",
  headline: HEADLINES[0],
  message: MESSAGE_PRESETS[0].text,
  hosts: "",
  hostsMode: "couple",
  photoUrl: null,
  musicTrack: null,
};

type Phase = "intro" | "steps" | "done";
const KEY = "xz_wizard_v2";
const STEPS = [
  { title: "Kelin va kuyovning ismlari", sub: "Taklifnomada shunday yoziladi" },
  { title: "To‘y qachon?", sub: "Sana va bazm boshlanish vaqti" },
  { title: "To‘y qayerda?", sub: "Joy va hudud — shu hududdagi xizmatlarni ham ko‘rsatamiz" },
  { title: "Dizaynni tanlang", sub: "12 ta milliy va zamonaviy shablon" },
  { title: "Surat va musiqa", sub: "Ixtiyoriy — o‘tkazib yuborsangiz ham bo‘ladi" },
  { title: "Taklifnomangiz tayyor!", sub: "Ko‘rib chiqing va Telegram’ga bepul oling" },
];

export function InviteWizard({ loggedIn, botUsername }: { loggedIn: boolean; botUsername: string }) {
  const router = useRouter();
  const [d, setD] = useState<Draft>(EMPTY);
  const [phase, setPhase] = useState<Phase>("intro");
  const [step, setStep] = useState(0);
  const [going, setGoing] = useState(false);
  const [textOpen, setTextOpen] = useState(false);
  const [fontMode, setFontMode] = useState(false);
  const [cabinet, setCabinet] = useState<string | null>(null);
  const latest = useRef(d);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const loaded = useRef(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const s = JSON.parse(raw) as { d?: Partial<Draft>; phase?: Phase; step?: number };
        const saved = { ...s.d };
        // an earlier version auto-filled these when "Uyda" was picked — drop them so the example shows instead
        if (saved.venueName === "Kuyovning uyi" || saved.venueName === "Kelinning uyi") saved.venueName = "";
        // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time restore from storage
        setD((x) => ({ ...x, ...saved }));
        if (s.phase === "done") setPhase("done");
        if (typeof s.step === "number") setStep(s.step);
      }
    } catch {}
    loaded.current = true;
  }, []);
  useEffect(() => {
    latest.current = d;
    if (!loaded.current) return;
    try {
      localStorage.setItem(KEY, JSON.stringify({ d, phase: phase === "steps" ? "intro" : phase, step }));
    } catch {}
  }, [d, phase, step]);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [phase, step]);

  // After “Telegram’ga olish” in a normal browser: once the bot has delivered the files,
  // sign this browser in by itself (one-time key cookie, see /api/draft/session) — no login step.
  useEffect(() => {
    if (phase !== "done" || loggedIn || cabinet) return;
    let stop = false;
    let tries = 0;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const check = async () => {
      if (stop) return;
      const r = await fetch("/api/draft/session", { method: "POST" }).catch(() => null);
      const j = (await r?.json().catch(() => null)) as { status?: string; next?: string } | null;
      if (stop) return;
      if (j?.status === "signed_in") {
        stop = true;
        setCabinet(j.next ?? "/kabinet");
        toast.success("Kabinetingiz tayyor — bu qurilmada qayta kirish shart emas");
        router.refresh();
        return;
      }
      if (j?.status !== "pending") return; // no key in this browser — nothing to wait for
      tries++;
      if (tries < 200) timer = setTimeout(check, tries < 40 ? 3000 : 10000);
    };
    const onBack = () => {
      if (document.visibilityState === "visible" && !stop) {
        if (timer) clearTimeout(timer);
        void check();
      }
    };
    void check();
    document.addEventListener("visibilitychange", onBack);
    window.addEventListener("focus", onBack);
    return () => {
      stop = true;
      if (timer) clearTimeout(timer);
      document.removeEventListener("visibilitychange", onBack);
      window.removeEventListener("focus", onBack);
    };
  }, [phase, loggedIn, cabinet, router]);

  const payload = (cur: Draft) => ({
    ...cur,
    weddingDate: cur.noDate ? "" : cur.weddingDate,
    hosts: cur.hostsMode === "couple" ? coupleHosts(cur.groomName, cur.brideName) : cur.hosts,
    eventTime: cur.eventTime || null,
    kind: "invite",
  });
  async function save(go = false) {
    const r = await fetch("/api/draft", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...payload(latest.current), go }) });
    const j = (await r.json().catch(() => ({}))) as { code?: string; bot?: string; error?: string };
    if (j.code && j.code !== latest.current.code) setD((x) => ({ ...x, code: j.code! }));
    if (!r.ok) throw new Error(j.error ?? "Saqlab bo‘lmadi");
    return j;
  }
  const set = (p: Partial<Draft>) => {
    setD((x) => ({ ...x, ...p }));
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => void save().catch(() => {}), 1200);
  };

  async function deliver() {
    setGoing(true);
    try {
      if (timer.current) clearTimeout(timer.current);
      const j = await save(true);
      // remember “done” before the browser leaves for Telegram, so coming back shows the next steps
      try {
        localStorage.setItem(KEY, JSON.stringify({ d: { ...latest.current, code: j.code ?? latest.current.code }, phase: "done", step: 5 }));
      } catch {}
      const next = await deliverDraft(j.code, j.bot);
      setPhase("done");
      if (next) {
        setCabinet(next);
        toast.success("Tayyor! PDF, PNG rasm va havola Telegram chatingizga yuborildi 📩");
        router.refresh();
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Xatolik");
    } finally {
      setTimeout(() => setGoing(false), 1200);
    }
  }

  const iso = !d.noDate && d.weddingDate ? `${d.weddingDate}T00:00:00.000Z` : null;
  const data = useMemo<CardData>(
    () => ({
      groomName: d.groomName.trim() || "Azizbek",
      brideName: d.brideName.trim() || "Madina",
      weddingDate: iso ?? (d.noDate ? null : "2027-06-12T00:00:00.000Z"),
      headline: d.headline,
      message: d.message,
      hosts: d.hostsMode === "couple" ? coupleHosts(d.groomName.trim() || "Azizbek", d.brideName.trim() || "Madina") : d.hosts || null,
      url: "https://xizmatdamiz24.uz",
      fontId: d.fontId,
      photoUrl: d.photoUrl,
      events: [{ kind: "bazm", title: "To‘y bazmi", date: iso, time: d.eventTime || "18:00", placeName: d.venueName || null, address: d.venueAddress || null, lat: null, lng: null }],
    }),
    [d, iso],
  );

  const canNext = step === 0 ? d.groomName.trim().length >= 2 && d.brideName.trim().length >= 2 : step === 1 ? d.noDate || !!d.weddingDate : true;
  const started = !!(d.groomName || d.brideName);
  const begin = () => {
    setPhase("steps");
    setStep((s) => (started ? s : 0));
  };
  const restart = () => {
    setD(EMPTY);
    setStep(0);
    setCabinet(null);
    setPhase("steps");
  };

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-40 border-b border-line/70 bg-paper/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-3xl items-center gap-2 px-4">
          <Link href="/" onClick={() => setPhase("intro")} className="flex items-center gap-2">
            <LogoMark className="size-8" />
            <Wordmark size="sm" />
          </Link>
          <span className="flex-1" />
          <Link href={loggedIn ? "/kabinet" : "/kirish"} className="flex h-9 shrink-0 items-center rounded-full border border-line bg-surface px-3.5 text-[13.5px] font-bold">
            {loggedIn ? "Kabinet" : "Kirish"}
          </Link>
          <SiteMenu botUsername={botUsername} loggedIn={loggedIn} />
        </div>
      </header>

      {phase === "intro" && <Intro
          started={started}
          onStart={begin}
          onRestart={restart}
          onPick={(id) => {
            set({ templateId: id });
            begin();
          }}
          botUsername={botUsername}
        />}

      {phase === "steps" && (
        <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col pb-[calc(96px+env(safe-area-inset-bottom))]">
          {/* progress */}
          <div className="flex items-center gap-3 px-4 pt-3">
            <button
              type="button"
              onClick={() => (step === 0 ? setPhase("intro") : setStep(step - 1))}
              className="grid size-10 shrink-0 place-items-center rounded-full bg-line-2 text-ink-2"
              aria-label="Orqaga"
            >
              <ArrowLeft className="size-5" />
            </button>
            <div className="flex flex-1 gap-1.5">
              {STEPS.map((_, i) => (
                <span key={i} className={cn("h-1.5 flex-1 rounded-full transition", i <= step ? "bg-brand" : "bg-line")} />
              ))}
            </div>
            <span className="w-9 text-right text-[13px] font-bold text-muted tnum">{step + 1}/{STEPS.length}</span>
          </div>

          {/* small live preview */}
          <div className={cn("bg-grain mx-4 mt-3 flex justify-center rounded-3xl bg-[#efe9df] py-4", step === 5 && "py-6")}>
            <div style={{ width: step === 5 ? "min(80vw, calc(52dvh * 148 / 210), 360px)" : "min(56vw, calc(30dvh * 148 / 210), 230px)" }}>
              <div className="overflow-hidden rounded-[14px] shadow-[0_20px_44px_-20px_rgb(29_26_22/0.5)] ring-1 ring-black/5">
                <InvitationCard data={data} template={d.templateId} side="front" ratio={148 / 210} />
              </div>
            </div>
          </div>

          <div key={step} className="animate-fade-up px-4 pt-5">
            <h1 className="font-display text-[28px] font-semibold leading-tight tracking-tight">{STEPS[step].title}</h1>
            <p className="mt-1 text-[14.5px] text-muted">{STEPS[step].sub}</p>

            <div className="mt-5 flex flex-col gap-4">
              {step === 0 && (
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Kuyov">
                    <Input value={d.groomName} onChange={(e) => set({ groomName: e.target.value.slice(0, 40) })} placeholder="Azizbek" className="h-13 text-[17px]" autoComplete="off" autoFocus />
                  </Field>
                  <Field label="Kelin">
                    <Input value={d.brideName} onChange={(e) => set({ brideName: e.target.value.slice(0, 40) })} placeholder="Madina" className="h-13 text-[17px]" autoComplete="off" />
                  </Field>
                </div>
              )}

              {step === 1 && (
                <>
                  {!d.noDate && (
                    <div className="grid grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] gap-3">
                      <Field label="Sana">
                        <DatePicker value={d.weddingDate} onChange={(v) => set({ weddingDate: v })} minToday />
                      </Field>
                      <Field label="Bazm vaqti">
                        <TimePicker value={d.eventTime} onChange={(v) => set({ eventTime: v })} />
                      </Field>
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => set({ noDate: !d.noDate })}
                    className={cn("flex h-12 items-center gap-2.5 rounded-2xl px-4 text-left text-[14.5px] font-semibold ring-1", d.noDate ? "bg-brand-50 text-brand ring-brand" : "bg-surface ring-line")}
                  >
                    <span className={cn("grid size-5 place-items-center rounded-md border-2", d.noDate ? "border-brand bg-brand text-white" : "border-faint")}>{d.noDate && <Check className="size-3.5" />}</span>
                    Sana hali aniq emas — keyin qo‘shaman
                  </button>
                </>
              )}

              {step === 2 && (
                <>
                  <div>
                    <div className="mb-1.5 text-[13.5px] font-semibold text-ink-2">Qayerda o‘tadi?</div>
                    <div className="grid grid-cols-3 gap-1 rounded-2xl bg-line-2 p-1" role="radiogroup" aria-label="Qayerda o‘tadi?">
                      {VENUE_KINDS.map((k) => {
                        const on = (d.venueKind ?? "hall") === k.id;
                        return (
                          <button
                            key={k.id}
                            type="button"
                            role="radio"
                            aria-checked={on}
                            onClick={() => {
                              if (!on) set({ venueKind: k.id });
                            }}
                            className={cn("h-11 rounded-xl text-[14px] font-bold transition", on ? "bg-surface text-brand shadow-sm" : "text-muted")}
                          >
                            {k.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  {(d.venueKind ?? "hall") === "home" ? (
                    <Field label="Manzilni kiriting" hint="Taklifnomada shunday yoziladi — mo‘ljal ham qo‘shsangiz, mehmonlar adashmaydi">
                      <Input
                        value={d.venueName}
                        onChange={(e) => set({ venueName: e.target.value.slice(0, 120) })}
                        placeholder="Masalan: Chilonzor tumani, 9-kvartal, 12-uy"
                        className="h-12 text-[16px]"
                      />
                    </Field>
                  ) : (
                    <Field label={(d.venueKind ?? "hall") === "hall" ? "To‘yxona nomi" : "Joy nomi"}>
                      <Input
                        value={d.venueName}
                        onChange={(e) => set({ venueName: e.target.value.slice(0, 120) })}
                        placeholder={(d.venueKind ?? "hall") === "hall" ? "“Navro‘z” to‘yxonasi" : "Restoran, choyxona, bog‘…"}
                        className="h-12 text-[16px]"
                      />
                    </Field>
                  )}
                  <RegionDistrict region={d.region} district={d.district} onChange={(v) => set(v)} />
                  {(d.venueKind ?? "hall") !== "home" && (
                    <Field label="Manzil" hint="Ixtiyoriy — xaritani keyin qo‘shasiz">
                      <Input value={d.venueAddress} onChange={(e) => set({ venueAddress: e.target.value.slice(0, 200) })} placeholder="Ko‘cha, mo‘ljal" className="h-12 text-[16px]" />
                    </Field>
                  )}
                </>
              )}

              {step === 3 && (
                <>
                  {fontMode ? (
                    <FontGrid theme={getTheme(d.templateId)} names={`${data.groomName} & ${data.brideName}`} value={d.fontId} onChange={(id) => set({ fontId: id })} />
                  ) : (
                    <TemplateGrid data={data} value={d.templateId} onChange={(id) => set({ templateId: id })} />
                  )}
                  <button type="button" onClick={() => setFontMode(!fontMode)} className="flex h-11 items-center justify-center gap-2 rounded-xl bg-line-2 text-[14px] font-bold text-ink-2">
                    <Type className="size-4" /> {fontMode ? "Shablonlarga qaytish" : "Yozuv shriftini o‘zgartirish"}
                  </button>
                </>
              )}

              {step === 4 && (
                <>
                  <PhotoPicker value={d.photoUrl} onChange={(u) => set({ photoUrl: u })} />
                  <MusicPicker value={d.musicTrack} onChange={(m) => set({ musicTrack: m })} />
                </>
              )}

              {step === 5 && (
                <>
                  <div className="grid grid-cols-2 gap-2">
                    <button type="button" onClick={() => setTextOpen(true)} className="flex h-12 items-center justify-center gap-2 rounded-2xl bg-surface text-[14px] font-bold ring-1 ring-line">
                      <PenLine className="size-4" /> Matn
                    </button>
                    <button type="button" onClick={() => setStep(3)} className="flex h-12 items-center justify-center gap-2 rounded-2xl bg-surface text-[14px] font-bold ring-1 ring-line">
                      <RotateCcw className="size-4" /> Dizayn
                    </button>
                  </div>
                  <ul className="flex flex-col gap-2 rounded-2xl bg-surface p-4 text-[14px] ring-1 ring-line">
                    {["Chop etish uchun PDF (old va orqa tomoni)", "Instagram story uchun PNG rasm", "Mehmonlarga yuboriladigan onlayn havola: xarita, “Kelaman” tugmasi"].map((t) => (
                      <li key={t} className="flex gap-2.5">
                        <Check className="mt-0.5 size-4 shrink-0 text-ok" /> {t}
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {phase === "steps" && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line/70 bg-paper/95 px-4 pt-3 backdrop-blur" style={{ paddingBottom: "calc(12px + env(safe-area-inset-bottom))" }}>
          <div className="mx-auto max-w-3xl">
            {step < 5 ? (
              <div className="flex gap-2">
                {step === 4 && (
                  <button type="button" onClick={() => setStep(5)} className="h-14 rounded-2xl px-5 text-[15px] font-bold text-muted">
                    O‘tkazib yuborish
                  </button>
                )}
                <button
                  type="button"
                  disabled={!canNext}
                  onClick={() => setStep(step + 1)}
                  className="flex h-14 flex-1 items-center justify-center gap-2 rounded-2xl bg-brand text-[16px] font-bold text-white transition active:scale-[0.98] disabled:opacity-40"
                >
                  Davom etish <ArrowRight className="size-5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={deliver}
                disabled={going}
                className="flex min-h-14 w-full items-center justify-center gap-2.5 rounded-2xl bg-brand px-5 text-[16px] font-bold text-white shadow-[0_14px_30px_-14px_rgb(23_70_62/0.8)] transition active:scale-[0.98] disabled:opacity-70"
              >
                {going ? <Loader2 className="size-5 animate-spin" /> : <Send className="size-5" />}
                <span className="flex flex-col items-start leading-tight">
                  <span>Telegram’ga bepul olish</span>
                  <span className="text-[12px] font-semibold text-white/75">PDF + PNG + havola</span>
                </span>
              </button>
            )}
          </div>
        </div>
      )}

      {phase === "done" && <Done d={d} data={data} cabinet={cabinet} loggedIn={loggedIn} going={going} onResend={deliver} onEdit={() => { setPhase("steps"); setStep(5); }} onNew={restart} />}

      <Sheet open={textOpen} onClose={() => setTextOpen(false)} title="Taklifnoma matni">
        <div className="pb-4">
          <TextPanel
            headline={d.headline}
            message={d.message}
            hosts={d.hosts}
            groom={d.groomName}
            bride={d.brideName}
            mode={d.hostsMode}
            onModeChange={(m) => setD((x) => ({ ...x, hostsMode: m }))}
            onChange={(p) => set(p)}
          />
          <button type="button" onClick={() => setTextOpen(false)} className="mt-5 h-13 w-full rounded-2xl bg-brand py-3.5 text-[16px] font-bold text-white">Tayyor</button>
        </div>
      </Sheet>
    </div>
  );
}

/* ───────── first screen: one clear action ───────── */

function Intro({ started, onStart, onRestart, onPick, botUsername }: { started: boolean; onStart: () => void; onRestart: () => void; onPick: (id: string) => void; botUsername: string }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    try {
      if (sessionStorage.getItem("xz_seen")) return;
      sessionStorage.setItem("xz_seen", "1");
    } catch {}
    void fetch("/api/ping", { method: "POST" }).catch(() => {});
  }, []);
  useEffect(() => {
    const t = setInterval(() => setI((x) => (x + 1) % 6), 2600);
    return () => clearInterval(t);
  }, []);
  const tpl = ["naqsh", "suzani", "oltin", "bog", "zumrad", "shom"][i];
  const sample: CardData = {
    groomName: "Azizbek",
    brideName: "Madina",
    weddingDate: "2027-06-12T00:00:00.000Z",
    headline: HEADLINES[0],
    message: MESSAGE_PRESETS[0].text,
    hosts: "Hurmat bilan, Azizbek va Madina",
    url: "https://xizmatdamiz24.uz",
    events: [{ kind: "bazm", title: "To‘y bazmi", date: "2027-06-12T00:00:00.000Z", time: "18:00", placeName: "“Navro‘z” to‘yxonasi", address: null, lat: null, lng: null }],
  };
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col px-5 pb-10 pt-6">
      <HeroCarousel
        className="-mx-5 -mb-10 -mt-6"
        templates={HERO_TEMPLATES}
        onPick={onPick}
        fallback={
          <div className="bg-grain relative flex justify-center rounded-[28px] bg-[#efe9df] py-6">
        <div style={{ width: "min(62vw, calc(40dvh * 148 / 210), 260px)" }} className="relative">
          {THEME_LIST.filter((t) => ["naqsh", "suzani", "oltin", "bog", "zumrad", "shom"].includes(t.id)).map((t) => (
            <div key={t.id} className={cn("overflow-hidden rounded-[14px] shadow-[0_24px_50px_-22px_rgb(29_26_22/0.55)] ring-1 ring-black/5 transition-opacity duration-700", t.id === tpl ? "relative opacity-100" : "absolute inset-0 opacity-0")}>
              <InvitationCard data={sample} template={t.id} side="front" ratio={148 / 210} />
            </div>
          ))}
        </div>
      </div>
        }
      />

      <h1 className="mt-6 text-center font-display text-[34px] font-semibold leading-[1.08] tracking-tight">
        To‘y taklifnomangizni <span className="italic text-gold">2 daqiqada</span> yarating
      </h1>
      <p className="mt-2 text-center text-[15px] leading-relaxed text-muted">Bepul va ro‘yxatdan o‘tmasdan. Tayyor PDF, rasm va onlayn havola Telegram’ingizga keladi.</p>

      <button type="button" onClick={onStart} className="mt-6 flex h-14 items-center justify-center gap-2 rounded-2xl bg-brand text-[16.5px] font-bold text-white shadow-[0_14px_30px_-14px_rgb(23_70_62/0.8)] transition active:scale-[0.98]">
        {started ? "Davom ettirish" : "Taklifnoma yaratish"} <ArrowRight className="size-5" />
      </button>
      {started && (
        <button type="button" onClick={onRestart} className="mt-2 py-2 text-center text-[14px] font-semibold text-muted">
          Yangidan boshlash
        </button>
      )}

      <div className="mt-8 flex items-center gap-3 text-[12px] font-bold uppercase tracking-[0.14em] text-faint">
        <span className="h-px flex-1 bg-line" /> yana <span className="h-px flex-1 bg-line" />
      </div>
      <div className="mt-3 flex flex-col divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
        <IntroLink href="/xizmatlar" icon={Store} title="Xizmat qidirish" sub="To‘yxona, oshpaz, karnay-surnay, foto…" />
        <IntroLink href="/kalkulyator" icon={Calculator} title="To‘y xarajatini hisoblash" sub="1 daqiqada taxminiy summa" />
        <IntroLink href={`https://t.me/${botUsername}?start=vendor`} external icon={UserPlus} title="Xizmat ko‘rsatuvchimisiz?" sub="Katalogga bepul qo‘shiling" />
      </div>
    </main>
  );
}

function IntroLink({ href, icon: Icon, title, sub, external }: { href: string; icon: typeof Store; title: string; sub: string; external?: boolean }) {
  return (
    <Link href={href} target={external ? "_blank" : undefined} className="flex items-center gap-3 px-4 py-3.5 active:bg-paper">
      <Icon className="size-5 shrink-0 text-gold" />
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-bold">{title}</span>
        <span className="block truncate text-[12.5px] text-muted">{sub}</span>
      </span>
      <ChevronRight className="size-4 shrink-0 text-faint" />
    </Link>
  );
}

/* ───────── after delivery: next steps open up ───────── */

function Done({
  d,
  data,
  cabinet,
  loggedIn,
  going,
  onResend,
  onEdit,
  onNew,
}: {
  d: Draft;
  data: CardData;
  cabinet: string | null;
  loggedIn: boolean;
  going: boolean;
  onResend: () => void;
  onEdit: () => void;
  onNew: () => void;
}) {
  const [vendors, setVendors] = useState<VendorCardData[] | null>(null);
  const [scope, setScope] = useState<"district" | "region" | "all">("all");
  useEffect(() => {
    const q = new URLSearchParams();
    if (d.region) q.set("hudud", d.region);
    if (d.district) q.set("tuman", d.district);
    void fetch(`/api/vendors?${q}`)
      .then((r) => r.json())
      .then((j: { vendors: VendorCardData[]; scope: "district" | "region" | "all" }) => {
        setVendors(j.vendors);
        setScope(j.scope);
      })
      .catch(() => setVendors([]));
  }, [d.region, d.district]);
  const where = scope === "district" ? placeLabel(d.region, d.district) : scope === "region" ? d.region : "";
  const catalog = `/xizmatlar?${new URLSearchParams({ ...(d.region ? { hudud: d.region } : {}), ...(d.district && scope === "district" ? { tuman: d.district } : {}) })}`;
  const cab = cabinet ?? (loggedIn ? "/kabinet" : "/kirish?next=/kabinet");
  const mini = inMiniApp();

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-7 px-4 pb-14 pt-5">
      <section className="flex flex-col items-center gap-4 rounded-3xl border border-ok/20 bg-ok-50 px-5 py-6 text-center">
        <div className="w-[150px] overflow-hidden rounded-[12px] shadow-[0_16px_36px_-18px_rgb(29_26_22/0.5)] ring-1 ring-black/5">
          <InvitationCard data={data} template={d.templateId} side="front" ratio={148 / 210} />
        </div>
        <div>
          <div className="font-display text-[28px] font-semibold leading-tight">Taklifnomangiz tayyor!</div>
          <p className="mt-1 text-[14.5px] text-ink-2">
            {mini ? "PDF, PNG rasm va havola bot chatiga yuborildi." : "Telegram’da botni oching — PDF, PNG rasm va havola o‘sha yerda."}
          </p>
        </div>
        <div className="flex w-full flex-col gap-2 sm:flex-row sm:justify-center">
          <button type="button" onClick={onResend} disabled={going} className="flex h-12 items-center justify-center gap-2 rounded-2xl bg-brand px-5 text-[15px] font-bold text-white disabled:opacity-60">
            {going ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />} Telegram’ga qayta yuborish
          </button>
          <button type="button" onClick={onEdit} className="flex h-12 items-center justify-center gap-2 rounded-2xl bg-surface px-5 text-[15px] font-bold ring-1 ring-line">
            <PenLine className="size-4" /> O‘zgartirish
          </button>
        </div>
      </section>

      <section>
        <div className="mb-3 flex items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-[26px] font-semibold leading-tight">{where ? `${where}dagi xizmatlar` : "To‘y xizmatlari"}</h2>
            <p className="text-[13.5px] text-muted">To‘yxona, oshpaz, karnay-surnay, foto-video…</p>
          </div>
          <Link href={catalog} className="shrink-0 text-[14px] font-bold text-brand">Hammasi →</Link>
        </div>
        {vendors === null ? (
          <div className="grid h-40 place-items-center"><Loader2 className="size-6 animate-spin text-muted" /></div>
        ) : vendors.length ? (
          <div className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none]">
            {vendors.map((v) => (
              <div key={v.id} className="w-[72%] shrink-0 snap-start sm:w-[44%]">
                <VendorCard v={v} />
              </div>
            ))}
          </div>
        ) : (
          <Link href={catalog} className="block rounded-3xl border border-dashed border-line bg-surface px-5 py-8 text-center text-[14px] text-muted">
            Bu hududda xizmatlar hali qo‘shilmoqda. Katalogni ko‘rish →
          </Link>
        )}
      </section>

      <section>
        <h2 className="mb-3 font-display text-[26px] font-semibold leading-tight">Keyingi qadamlar</h2>
        <div className="grid gap-2.5 sm:grid-cols-3">
          <NextCard href={cab} icon={Users} title="Mehmonlarga ism bilan" sub="“Hurmatli Alisher aka!” — har biriga alohida havola" />
          <NextCard href="/kalkulyator" icon={Calculator} title="Xarajatlarni hisoblash" sub="To‘y qanchaga tushishini bilib oling" />
          <NextCard href={cab} icon={ClipboardList} title="To‘y rejasi" sub="Sovchilikdan kelin salomgacha, qadamma-qadam" />
        </div>
      </section>

      <button type="button" onClick={onNew} className="mx-auto py-2 text-[14px] font-semibold text-muted">
        Boshqa taklifnoma yaratish
      </button>
    </main>
  );
}

function NextCard({ href, icon: Icon, title, sub }: { href: string; icon: typeof Users; title: string; sub: string }) {
  return (
    <Link href={href} className="flex items-center gap-3.5 rounded-2xl border border-line bg-surface p-4 active:scale-[0.99] sm:flex-col sm:items-start">
      <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-gold-50 text-gold-600">
        <Icon className="size-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-bold">{title}</span>
        <span className="block text-[12.5px] leading-snug text-muted">{sub}</span>
      </span>
    </Link>
  );
}
