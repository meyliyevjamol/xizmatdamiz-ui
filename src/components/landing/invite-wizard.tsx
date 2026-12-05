"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, Loader2, PenLine, Send, Type } from "lucide-react";
import { toast } from "sonner";
import { InvitationCard } from "@/components/invitation/card";
import { THEME_LIST, getTheme } from "@/components/invitation/templates";
import { FontGrid, HEADLINES, MESSAGE_PRESETS, MusicPicker, PhotoPicker, TemplateGrid, TextPanel, coupleHosts, type HostMode } from "@/components/invitation/pickers";
import type { CardData } from "@/components/invitation/types";
import { Button, buttonClass } from "@/components/ui/button";
import { DatePicker } from "@/components/ui/date-picker";
import { TimePicker } from "@/components/ui/time-picker";
import { Field, Input, Segmented } from "@/components/ui/field";
import { RegionDistrict } from "@/components/ui/region-select";
import { Sheet } from "@/components/ui/sheet";
import { VendorCard } from "@/components/services/vendor-card";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeaderView, vendorBotUrl } from "@/components/site-nav";
import type { VendorCardData } from "@/lib/vendors";
import { placeLabel } from "@/lib/districts";
import { cn } from "@/lib/utils";
import { deliverDraft, inMiniApp } from "@/lib/tg-client";
import { Reveal, ScrollLinked, Tilt } from "@/components/ui/motion";
import { ScrollStory, type StoryChapter } from "./scroll-story";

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
  { title: "Taklifnomangiz tayyor", sub: "Ko‘rib chiqing va Telegram’ga bepul oling" },
];
const DELIVERABLES = ["Chop etish uchun PDF (old va orqa tomoni)", "Instagram story uchun PNG rasm", "Mehmonlarga yuboriladigan onlayn havola: xarita, “Kelaman” tugmasi"];

const SAMPLE: CardData = {
  groomName: "Azizbek",
  brideName: "Madina",
  weddingDate: "2027-06-12T00:00:00.000Z",
  headline: HEADLINES[0],
  message: MESSAGE_PRESETS[0].text,
  hosts: "Hurmat bilan, Azizbek va Madina",
  url: "https://xizmatdamiz24.uz",
  events: [{ kind: "bazm", title: "To‘y bazmi", date: "2027-06-12T00:00:00.000Z", time: "18:00", placeName: "“Navro‘z” to‘yxonasi", address: null, lat: null, lng: null }],
};

const DONE_FRESH_MS = 2 * 60 * 60 * 1000;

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
  /** when the invitation was handed to the bot — the "done" screen only comes back for a while after that */
  const doneAt = useRef<number | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const s = JSON.parse(raw) as { d?: Partial<Draft>; phase?: Phase; step?: number; at?: number };
        const saved = { ...s.d };
        // an earlier version auto-filled these when "Uyda" was picked — drop them so the example shows instead
        if (saved.venueName === "Kuyovning uyi" || saved.venueName === "Kelinning uyi") saved.venueName = "";
        // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time restore from storage
        setD((x) => ({ ...x, ...saved }));
        // a finished invitation from long ago should not hide the home page
        if (s.phase === "done" && typeof s.at === "number" && Date.now() - s.at < DONE_FRESH_MS) {
          doneAt.current = s.at;
          setPhase("done");
        }
        if (typeof s.step === "number") setStep(s.step);
      }
    } catch {}
    loaded.current = true;
  }, []);
  useEffect(() => {
    latest.current = d;
    if (!loaded.current) return;
    try {
      if (phase !== "done") doneAt.current = null;
      else doneAt.current ??= Date.now();
      localStorage.setItem(KEY, JSON.stringify({ d, phase: phase === "steps" ? "intro" : phase, step, at: doneAt.current ?? undefined }));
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
        localStorage.setItem(KEY, JSON.stringify({ d: { ...latest.current, code: j.code ?? latest.current.code }, phase: "done", step: 5, at: Date.now() }));
      } catch {}
      const next = await deliverDraft(j.code, j.bot);
      setPhase("done");
      if (next) {
        setCabinet(next);
        toast.success("Tayyor! PDF, PNG rasm va havola Telegram chatingizga yuborildi");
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
  const venue = d.venueKind ?? "hall";
  const last = step === STEPS.length - 1;

  return (
    <div className="flex min-h-dvh flex-col bg-surface">
      <SiteHeaderView loggedIn={loggedIn} botUsername={botUsername} onHome={() => setPhase("intro")} />

      {phase === "intro" && (
        <Intro
          started={started}
          onStart={begin}
          onRestart={restart}
          onPick={(id) => {
            set({ templateId: id });
            begin();
          }}
          botUsername={botUsername}
          loggedIn={loggedIn}
        />
      )}

      {phase === "steps" && (
        <main className="container-page flex-1 pb-[calc(92px+env(safe-area-inset-bottom))] lg:pb-16">
          <div className="mx-auto grid max-w-5xl gap-x-14 lg:grid-cols-[minmax(0,1fr)_380px] lg:pt-10">
            <div className="min-w-0">
              {/* progress */}
              <div className="flex items-center gap-3 pt-3 lg:pt-0">
                <button
                  type="button"
                  onClick={() => (step === 0 ? setPhase("intro") : setStep(step - 1))}
                  className="-ml-2 grid size-10 shrink-0 place-items-center rounded-full text-ink-2 transition-colors hover:bg-line-2"
                  aria-label="Orqaga"
                >
                  <ArrowLeft className="size-5" />
                </button>
                <div className="flex flex-1 gap-1" role="progressbar" aria-valuemin={1} aria-valuemax={STEPS.length} aria-valuenow={step + 1}>
                  {STEPS.map((_, i) => (
                    <span key={i} className={cn("h-1 flex-1 rounded-full transition-colors", i <= step ? "bg-brand" : "bg-line")} />
                  ))}
                </div>
                <span className="w-8 text-right text-[13px] font-medium text-muted tnum">
                  {step + 1}/{STEPS.length}
                </span>
              </div>

              {/* phones: small live preview above the form */}
              <div className={cn("mt-3 flex justify-center rounded-2xl bg-line-2 py-4 lg:hidden", last && "py-6")}>
                <div style={{ width: last ? "min(78vw, calc(50dvh * 148 / 210), 340px)" : "min(52vw, calc(28dvh * 148 / 210), 220px)" }}>
                  <div className="overflow-hidden rounded-xl shadow-lift ring-1 ring-ink/5">
                    <InvitationCard data={data} template={d.templateId} side="front" ratio={148 / 210} />
                  </div>
                </div>
              </div>

              <div key={step} className="animate-fade-up pt-6 lg:pt-10">
                <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{STEPS[step].title}</h1>
                <p className="mt-1.5 text-[15px] text-muted">{STEPS[step].sub}</p>

                <div className="mt-6 flex flex-col gap-4">
                  {step === 0 && (
                    <div className="grid grid-cols-2 gap-3">
                      <Field label="Kuyov">
                        <Input value={d.groomName} onChange={(e) => set({ groomName: e.target.value.slice(0, 40) })} placeholder="Azizbek" className="h-12" autoComplete="off" autoFocus />
                      </Field>
                      <Field label="Kelin">
                        <Input value={d.brideName} onChange={(e) => set({ brideName: e.target.value.slice(0, 40) })} placeholder="Madina" className="h-12" autoComplete="off" />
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
                      <label className={cn("flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-[15px] font-medium transition-colors", d.noDate ? "border-brand bg-brand-50" : "border-line hover:border-faint")}>
                        <input type="checkbox" checked={d.noDate} onChange={() => set({ noDate: !d.noDate })} className="peer sr-only" />
                        <span className={cn("grid size-5 shrink-0 place-items-center rounded-md border-2 transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand", d.noDate ? "border-brand bg-brand text-white" : "border-faint")}>
                          {d.noDate && <Check className="size-3.5" strokeWidth={3} />}
                        </span>
                        Sana hali aniq emas — keyin qo‘shaman
                      </label>
                    </>
                  )}

                  {step === 2 && (
                    <>
                      <div className="flex flex-col gap-1.5">
                        <span className="text-[13px] font-medium text-ink-2">Qayerda o‘tadi?</span>
                        <Segmented label="Qayerda o‘tadi?" value={venue} onChange={(id) => set({ venueKind: id })} options={VENUE_KINDS} />
                      </div>
                      {venue === "home" ? (
                        <Field label="Manzilni kiriting" hint="Taklifnomada shunday yoziladi — mo‘ljal ham qo‘shsangiz, mehmonlar adashmaydi">
                          <Input value={d.venueName} onChange={(e) => set({ venueName: e.target.value.slice(0, 120) })} placeholder="Masalan: Chilonzor tumani, 9-kvartal, 12-uy" className="h-12" />
                        </Field>
                      ) : (
                        <Field label={venue === "hall" ? "To‘yxona nomi" : "Joy nomi"}>
                          <Input value={d.venueName} onChange={(e) => set({ venueName: e.target.value.slice(0, 120) })} placeholder={venue === "hall" ? "“Navro‘z” to‘yxonasi" : "Restoran, choyxona, bog‘…"} className="h-12" />
                        </Field>
                      )}
                      <RegionDistrict region={d.region} district={d.district} onChange={(v) => set(v)} />
                      {venue !== "home" && (
                        <Field label="Manzil" hint="Ixtiyoriy — xaritani keyin qo‘shasiz">
                          <Input value={d.venueAddress} onChange={(e) => set({ venueAddress: e.target.value.slice(0, 200) })} placeholder="Ko‘cha, mo‘ljal" className="h-12" />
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
                      <Button variant="soft" onClick={() => setFontMode(!fontMode)}>
                        <Type /> {fontMode ? "Shablonlarga qaytish" : "Yozuv shriftini o‘zgartirish"}
                      </Button>
                    </>
                  )}

                  {step === 4 && (
                    <>
                      <PhotoPicker value={d.photoUrl} onChange={(u) => set({ photoUrl: u })} />
                      <MusicPicker value={d.musicTrack} onChange={(m) => set({ musicTrack: m })} />
                    </>
                  )}

                  {last && (
                    <>
                      <div className="grid grid-cols-2 gap-2">
                        <Button variant="secondary" onClick={() => setTextOpen(true)}>
                          <PenLine /> Matnni o‘zgartirish
                        </Button>
                        <Button variant="secondary" onClick={() => setStep(3)}>
                          Boshqa dizayn
                        </Button>
                      </div>
                      <div className="rounded-2xl border border-line p-4">
                        <div className="text-[13px] font-medium text-muted">Telegram’ga nima keladi</div>
                        <ul className="mt-2.5 flex flex-col gap-2.5 text-[15px]">
                          {DELIVERABLES.map((t) => (
                            <li key={t} className="flex gap-2.5">
                              <Check className="mt-0.5 size-[18px] shrink-0 text-ok" /> {t}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* actions: fixed bar on phones, in the flow on wide screens */}
              <div
                className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 px-4 pt-3 backdrop-blur-md lg:static lg:mt-8 lg:border-0 lg:bg-transparent lg:p-0 lg:backdrop-blur-none"
                style={{ paddingBottom: "calc(12px + env(safe-area-inset-bottom))" }}
              >
                {!last ? (
                  <div className="flex gap-2">
                    {step === 4 && (
                      <Button variant="ghost" size="xl" onClick={() => setStep(5)} className="shrink-0 px-4 sm:px-5">
                        <span className="sm:hidden">O‘tkazish</span>
                        <span className="hidden sm:inline">O‘tkazib yuborish</span>
                      </Button>
                    )}
                    <Button size="xl" disabled={!canNext} onClick={() => setStep(step + 1)} className="min-w-0 flex-1 lg:flex-none lg:px-10">
                      Davom etish <ArrowRight />
                    </Button>
                  </div>
                ) : (
                  <Button size="xl" onClick={deliver} disabled={going} className="w-full lg:w-auto lg:px-10">
                    {going ? <Loader2 className="animate-spin" /> : <Send />}
                    Telegram’ga bepul olish
                  </Button>
                )}
              </div>
            </div>

            {/* wide screens: live preview stays beside the form */}
            <aside className="hidden lg:block">
              <div className="sticky top-24 rounded-2xl bg-line-2 p-8">
                <Tilt max={7} scale={1.02} className="overflow-hidden rounded-xl shadow-lift ring-1 ring-ink/5">
                  <InvitationCard data={data} template={d.templateId} side="front" ratio={148 / 210} />
                </Tilt>
                <p className="mt-4 text-center text-[13px] text-muted">Jonli ko‘rinish — yozganingiz shu yerda o‘zgaradi</p>
              </div>
            </aside>
          </div>
        </main>
      )}

      {phase === "done" && (
        <Done
          d={d}
          data={data}
          cabinet={cabinet}
          loggedIn={loggedIn}
          going={going}
          onResend={deliver}
          onEdit={() => {
            setPhase("steps");
            setStep(5);
          }}
          onNew={restart}
        />
      )}

      {phase !== "steps" && <SiteFooter botUsername={botUsername} />}

      <Sheet
        open={textOpen}
        onClose={() => setTextOpen(false)}
        title="Taklifnoma matni"
        footer={
          <Button size="lg" onClick={() => setTextOpen(false)} className="w-full">
            Tayyor
          </Button>
        }
      >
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
      </Sheet>
    </div>
  );
}

/* ───────── first screen ───────── */

/* the 3D story: the invitation that comes out of the envelope, then the designs that fan out behind it */
const STORY_CARDS = ["bog", "naqsh", "lola", "zumrad", "atlas", "minimal", "oltin"].map((id) => `/hero/${id}.jpg`);

function Intro({ started, onStart, onRestart, onPick, botUsername, loggedIn }: { started: boolean; onStart: () => void; onRestart: () => void; onPick: (id: string) => void; botUsername: string; loggedIn: boolean }) {
  useEffect(() => {
    try {
      if (sessionStorage.getItem("xz_seen")) return;
      sessionStorage.setItem("xz_seen", "1");
    } catch {}
    void fetch("/api/ping", { method: "POST" }).catch(() => {});
  }, []);

  const more = [
    { href: "/xizmatlar", title: "Xizmatlar katalogi", text: "To‘yxona, oshpaz, karnay-surnay, foto-video, dekor — hudud va bo‘sh sana bo‘yicha." },
    { href: "/kalkulyator", title: "Xarajatlar kalkulyatori", text: "Hudud, mehmonlar soni va to‘y darajasi — taxminiy summa darhol chiqadi." },
    { href: loggedIn ? "/kabinet" : "/kirish?next=/kabinet", title: "To‘y rejasi va mehmonlar", text: "Vazifalar, byudjet va har bir mehmonga ismi yozilgan taklifnoma." },
  ];
  const start = (
    <Button size="xl" onClick={onStart} className="group w-full sm:w-auto">
      {started ? "Davom ettirish" : "Taklifnoma yaratish"} <ArrowRight className="transition-transform duration-300 group-hover:translate-x-1" />
    </Button>
  );
  // the story the 3D scene plays, one chapter per screen of scrolling
  const chapters: StoryChapter[] = [
    {
      label: "Taklifnoma",
      kicker: "Bepul · ro‘yxatdan o‘tishsiz",
      lines: ["To‘y", "taklifnomasi", "2 daqiqada."],
      text: "Ism va sanani yozing, dizaynni tanlang. Chop etishga tayyor PDF, rasm va onlayn havola Telegram’ingizga keladi.",
      extra: (
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          {start}
          {started && (
            <Button variant="ghost" size="xl" onClick={onRestart} className="px-5">
              Yangidan boshlash
            </Button>
          )}
        </div>
      ),
    },
    { label: "Yozing", kicker: "Birinchi qadam", lines: ["Ism, sana,", "manzil."], text: "Kelin-kuyovning ismi, to‘y kuni va to‘yxona. Sana hali aniq bo‘lmasa, keyin qo‘shasiz." },
    { label: "Tanlang", kicker: "Ikkinchi qadam", lines: ["O‘n ikki", "dizayn."], text: "Milliy naqshdan minimalizmgacha. Xohlasangiz surat va musiqa qo‘shing — taklifnoma shu zahoti o‘zgaradi." },
    { label: "Oling", kicker: "Uchinchi qadam", lines: ["Telegram’da", "oling."], text: "Chop etishga tayyor PDF, story uchun rasm va mehmonlarga yuboriladigan havola chatingizga keladi." },
    { label: "To‘y kuni", kicker: "Qolgani — bayram", lines: ["Baxtli kun", "yaqin."], text: "Mehmonlar havolani ochadi, manzilni xaritada ko‘radi va “Kelaman” deb javob beradi.", extra: start },
  ];

  return (
    <main className="flex-1 bg-cream">
      <ScrollStory
        chapters={chapters}
        cards={STORY_CARDS}
        fallback={
          // no WebGL: the invitation on its envelope, as a still
          <div aria-hidden className="absolute inset-x-0 top-[7%] flex justify-center lg:inset-y-0 lg:left-[46%] lg:top-0 lg:items-center">
            <div className="relative w-[min(48vw,220px)] lg:w-80">
              <div className="absolute -inset-x-7 -bottom-9 top-12 -rotate-6 rounded-md bg-kraft shadow-lift" />
              <div className="relative rotate-2 overflow-hidden rounded-sm shadow-lift">
                <InvitationCard data={SAMPLE} template="bog" side="front" ratio={148 / 210} />
              </div>
            </div>
          </div>
        }
      />

      {/* all designs */}
      <section className="container-page py-16 lg:py-28">
        <Reveal className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
          <h2 className="font-display text-4xl font-semibold leading-none tracking-tight sm:text-5xl">Dizaynlar</h2>
          <p className="text-[15px] text-muted">Yoqqanini bosing — shu dizayn bilan boshlaysiz.</p>
        </Reveal>
        {/* even column counts only: .parallax-cols moves odd and even columns apart */}
        <ScrollLinked className="parallax-cols mt-10 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-4 lg:gap-x-6 xl:grid-cols-6">
          {THEME_LIST.map((t, i) => (
            <Reveal key={t.id} delay={(i % 6) * 70}>
              <button type="button" onClick={() => onPick(t.id)} className="group block w-full text-left">
                <Tilt className="overflow-hidden rounded-md shadow-soft ring-1 ring-ink/10 group-hover:shadow-lift group-hover:ring-ink/20">
                  <InvitationCard data={SAMPLE} template={t.id} side="front" ratio={148 / 210} />
                </Tilt>
                <span className="mt-3 block text-[15px] font-semibold">{t.name}</span>
                <span className="block text-[13px] leading-snug text-muted">{t.tagline}</span>
              </button>
            </Reveal>
          ))}
        </ScrollLinked>
      </section>

      {/* the rest of the product */}
      <section className="container-page pb-16 lg:pb-28">
        <Reveal as="h2" className="font-display text-4xl font-semibold leading-none tracking-tight sm:text-5xl">
          Taklifnomadan tashqari
        </Reveal>
        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          {more.map((m, i) => (
            <Reveal key={m.href} delay={i * 100} className="flex">
              <Link href={m.href} className="group flex flex-1 flex-col rounded-2xl border border-ink/10 bg-surface p-5 transition-[border-color,box-shadow,transform] duration-300 hover:-translate-y-1 hover:border-ink hover:shadow-lift">
                <span className="flex items-start justify-between gap-3">
                  <span className="text-lg font-semibold tracking-tight">{m.title}</span>
                  <ArrowUpRight className="size-5 shrink-0 text-faint transition-[color,transform] duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-ink" />
                </span>
                <span className="mt-2 text-[15px] leading-relaxed text-muted">{m.text}</span>
              </Link>
            </Reveal>
          ))}
        </div>

        {/* grows to full size as it comes up the screen */}
        <ScrollLinked className="mt-4 flex origin-bottom scale-[clamp(0.9,calc(0.86+var(--sp,1)*0.5),1)] flex-col gap-5 rounded-2xl bg-brand-700 p-6 text-white sm:flex-row sm:items-center sm:justify-between sm:p-8 lg:p-10">
          <div className="max-w-xl">
            <h3 className="font-display text-3xl font-semibold leading-[1.05] tracking-tight sm:text-4xl">Xizmat ko‘rsatasizmi? Katalogga bepul qo‘shiling</h3>
            <p className="mt-3 text-[15px] leading-relaxed text-white/75">To‘yxona, oshpaz, xonanda, foto-video, dekor, libos, bosmaxona… Telegram botda 5 ta savol. To‘y qilayotgan oilalar sizni hudud va sana bo‘yicha topadi, zayavkalar Telegram’ingizga keladi.</p>
          </div>
          <a href={vendorBotUrl(botUsername)} target="_blank" rel="noreferrer" className={buttonClass("secondary", "lg", "shrink-0 border-transparent")}>
            Bepul qo‘shilish <ArrowUpRight />
          </a>
        </ScrollLinked>
      </section>
    </main>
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
  const next = [
    { href: cab, title: "Mehmonlarga ism bilan yuboring", text: "“Hurmatli Alisher aka!” — har biriga alohida havola" },
    { href: "/kalkulyator", title: "Xarajatlarni hisoblang", text: "To‘y qanchaga tushishini bilib oling" },
    { href: cab, title: "To‘y rejasini tuzing", text: "Sovchilikdan kelin salomgacha, qadamma-qadam" },
  ];

  return (
    <main className="container-page flex-1 pb-16 pt-6 lg:pt-12">
      <div className="mx-auto flex max-w-4xl flex-col gap-12">
        <section className="flex flex-col items-center gap-6 rounded-2xl bg-paper px-5 py-8 text-center sm:flex-row sm:gap-8 sm:p-8 sm:text-left">
          <div className="w-36 shrink-0 overflow-hidden rounded-xl shadow-lift ring-1 ring-ink/5 sm:w-40">
            <InvitationCard data={data} template={d.templateId} side="front" ratio={148 / 210} />
          </div>
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1.5 text-sm font-semibold text-ok">
              <Check className="size-4" strokeWidth={2.5} /> Yuborildi
            </div>
            <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">Taklifnomangiz tayyor</h1>
            <p className="mt-2 text-[15px] leading-relaxed text-muted">{mini ? "PDF, PNG rasm va havola bot chatiga yuborildi." : "Telegram’da botni oching — PDF, PNG rasm va havola o‘sha yerda."}</p>
            <div className="mt-5 flex flex-col gap-2 sm:flex-row">
              <Button onClick={onResend} disabled={going}>
                {going ? <Loader2 className="animate-spin" /> : <Send />} Telegram’ga qayta yuborish
              </Button>
              <Button variant="secondary" onClick={onEdit}>
                <PenLine /> O‘zgartirish
              </Button>
            </div>
          </div>
        </section>

        <section>
          <div className="mb-4 flex items-end justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold tracking-tight sm:text-2xl">{where ? `${where}dagi xizmatlar` : "To‘y xizmatlari"}</h2>
              <p className="mt-0.5 text-sm text-muted">To‘yxona, oshpaz, karnay-surnay, foto-video…</p>
            </div>
            <Link href={catalog} className="shrink-0 text-sm font-semibold text-brand hover:underline">
              Hammasi
            </Link>
          </div>
          {vendors === null ? (
            <div className="grid h-40 place-items-center">
              <Loader2 className="size-6 animate-spin text-muted" />
            </div>
          ) : vendors.length ? (
            <div className="no-scrollbar -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0">
              {vendors.map((v) => (
                <div key={v.id} className="w-[72%] shrink-0 snap-start sm:w-[31%]">
                  <VendorCard v={v} />
                </div>
              ))}
            </div>
          ) : (
            <Link href={catalog} className="block rounded-2xl border border-dashed border-line px-5 py-8 text-center text-[15px] text-muted transition-colors hover:border-faint">
              Bu hududda xizmatlar hali qo‘shilmoqda. <span className="font-semibold text-brand">Katalogni ko‘rish</span>
            </Link>
          )}
        </section>

        <section>
          <h2 className="mb-4 text-xl font-bold tracking-tight sm:text-2xl">Keyingi qadamlar</h2>
          <div className="grid gap-3 sm:grid-cols-3">
            {next.map((n) => (
              <Link key={n.title} href={n.href} className="group flex items-start justify-between gap-3 rounded-2xl border border-line p-4 transition-colors hover:border-ink">
                <span className="min-w-0">
                  <span className="block text-[15px] font-semibold">{n.title}</span>
                  <span className="mt-1 block text-[13px] leading-snug text-muted">{n.text}</span>
                </span>
                <ArrowRight className="mt-0.5 size-[18px] shrink-0 text-faint transition-colors group-hover:text-ink" />
              </Link>
            ))}
          </div>
        </section>

        <Button variant="ghost" onClick={onNew} className="mx-auto">
          Boshqa taklifnoma yaratish
        </Button>
      </div>
    </main>
  );
}
