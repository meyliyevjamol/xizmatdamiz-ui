"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Check, Copy, ExternalLink, Gift, Loader2, MailOpen, MapPin, Music, Navigation, Volume2, VolumeX } from "lucide-react";
import { toast } from "sonner";
import { submitGift, submitRsvp, type PublicState } from "@/app/actions/public";
import { MONTHS, WEEKDAYS, cn, formatNumber, googleMapUrl, parseNumber, yandexMapUrl } from "@/lib/utils";
import { Map } from "@/components/map/map";
import { FloralSprig } from "./ornaments";
import { DividerArt, FrameArt, TOP_ART_WIDTH, TopArt } from "./theme-art";
import type { FontDef } from "./fonts";
import { QrSvg } from "./qr";
import { ArchPhoto } from "./card";
import { playMusic, type MusicPlayer } from "./music-player";
import { getTheme, nameFont, type Theme } from "./templates";
import type { CardData, CardEvent } from "./types";

export type GiftSettings = {
  showRsvp: boolean;
  showGifts: boolean;
  giftCardNumber: string | null;
  giftCardHolder: string | null;
  giftPayLink: string | null;
  giftNote: string | null;
};

export function InvitationPage({
  data,
  template,
  slug,
  gifts,
  preview = false,
  personal,
  musicTrack,
}: {
  data: CardData;
  template: string;
  slug: string;
  gifts: GiftSettings;
  preview?: boolean;
  /** "Hurmatli Alisher aka va oilasi!" — from ?g=code or ?m=name */
  personal?: { name: string; code: string | null } | null;
  musicTrack?: string | null;
}) {
  const t = getTheme(template);
  const vars = {
    "--bg": t.bg,
    "--surface": t.surface,
    "--ink": t.ink,
    "--muted": t.muted,
    "--accent": t.accent,
    "--soft": t.accentSoft,
    "--line": t.line,
    background: t.bg,
    color: t.ink,
  } as CSSProperties;
  const date = data.weddingDate ? new Date(data.weddingDate) : null;
  const dark = t.dark;
  const f = nameFont(t, data.fontId);

  return (
    <div style={vars} className="relative" data-theme-id={t.id}>
      {!preview && <OpeningCurtain t={t} f={f} data={data} personal={personal} slug={slug} musicTrack={musicTrack ?? null} />}
      {/* HERO */}
      <section
        className={cn("relative flex flex-col items-center justify-center overflow-hidden px-6 text-center", preview ? "min-h-[640px]" : "min-h-dvh")}
        style={{ backgroundImage: t.bgImage }}
      >
        <HeroFrame t={t} />
        <div className="relative flex flex-col items-center gap-6 py-20 animate-fade-up">
          {personal?.name && (
            <div className="max-w-[300px] text-[19px] leading-snug" style={{ fontFamily: t.bodyFont, fontStyle: "italic", color: t.headColor }}>
              Hurmatli {personal.name}!
            </div>
          )}
          {data.photoUrl ? (
            <div style={{ width: 168, containerType: "inline-size" }}>
              <div style={{ width: "100cqw" }}>
                <ArchPhoto src={data.photoUrl} t={t} w={100} />
              </div>
            </div>
          ) : (
            <TopOrnament t={t} />
          )}
          <div
            className="max-w-xs text-[13px] uppercase"
            style={{
              fontFamily: t.headlineFont,
              letterSpacing: t.headlineCase === "upper" ? "0.3em" : "0.02em",
              textTransform: t.headlineCase === "upper" ? "uppercase" : "none",
              fontSize: t.headlineCase === "upper" ? 12.5 : 20,
              fontStyle: t.headlineItalic ? "italic" : undefined,
              color: t.headColor,
            }}
          >
            {data.headline}
          </div>
          <HeroNames t={t} f={f} groom={data.groomName} bride={data.brideName} />
          {date && (
            <div className="flex items-center gap-4" style={{ fontFamily: t.displayFont }}>
              <span className="h-px w-10" style={{ background: t.accent }} />
              <span className="text-[22px] tracking-[0.14em]" style={{ color: t.ink }}>
                {String(date.getUTCDate()).padStart(2, "0")} · {String(date.getUTCMonth() + 1).padStart(2, "0")} · {date.getUTCFullYear()}
              </span>
              <span className="h-px w-10" style={{ background: t.accent }} />
            </div>
          )}
        </div>
        {!preview && (
          <div className="absolute bottom-8 flex flex-col items-center gap-2 text-[11px] uppercase tracking-[0.25em]" style={{ color: t.muted }}>
            Pastga suring
            <span className="h-8 w-px animate-pulse" style={{ background: t.accent }} />
          </div>
        )}
      </section>

      <div className="mx-auto flex max-w-[560px] flex-col gap-16 px-5 pb-16 pt-14 sm:px-8">
        {/* MESSAGE */}
        <section className="flex flex-col items-center gap-6 text-center">
          <SectionDivider t={t} />
          <p className="text-[21px] leading-[1.55]" style={{ fontFamily: t.bodyFont, fontStyle: t.bodyItalic ? "italic" : "normal" }}>
            {data.message}
          </p>
          {data.hosts && (
            <p className="text-[12.5px] uppercase tracking-[0.2em]" style={{ color: t.headColor, fontFamily: t.headlineFont }}>
              {data.hosts}
            </p>
          )}
        </section>

        {/* COUNTDOWN + CALENDAR */}
        {date && (
          <section className="flex flex-col items-center gap-8">
            <SectionTitle t={t} f={f}>To‘ygacha qoldi</SectionTitle>
            <Countdown t={t} date={date} time={data.events.find((e) => e.kind === "bazm")?.time ?? data.events[0]?.time ?? "00:00"} />
            <MiniCalendar t={t} date={date} />
          </section>
        )}

        {/* SCHEDULE */}
        {data.events.length > 0 && (
          <section className="flex flex-col gap-6">
            <SectionTitle t={t} f={f}>To‘y dasturi</SectionTitle>
            <div className="flex flex-col gap-5">
              {data.events.map((e, i) => (
                <EventBlock key={e.id ?? i} t={t} e={e} preview={preview} />
              ))}
            </div>
          </section>
        )}

        {/* RSVP */}
        {gifts.showRsvp && (
          <section className="flex flex-col gap-6">
            <SectionTitle t={t} f={f} sub="Iltimos, kelishingizni oldindan bildiring">Kelasizmi?</SectionTitle>
            <RsvpForm t={t} slug={slug} preview={preview} guestName={personal?.name} guestCode={personal?.code} />
          </section>
        )}

        {/* GIFTS */}
        {gifts.showGifts && (
          <section className="flex flex-col gap-6">
            <SectionTitle t={t} f={f} sub={gifts.giftNote ?? "Uzoqdagi mehmonlar uchun to‘yona va tilak"}>To‘yona va tilaklar</SectionTitle>
            <GiftBlock t={t} slug={slug} gifts={gifts} preview={preview} dark={dark} />
          </section>
        )}

        <footer className="flex flex-col items-center gap-4 pt-6 text-center">
          <SectionDivider t={t} />
          <div className="leading-none" style={{ fontFamily: f.css, color: t.ink, fontSize: f.style === "script" ? 44 * f.scale : 26, letterSpacing: f.style === "script" ? undefined : "0.12em", textTransform: f.style === "caps" || f.style === "sans" ? "uppercase" : undefined }}>
            {data.groomName} &amp; {data.brideName}
          </div>
        </footer>
        {!preview && (
          <Link
            href="/?utm_source=taklifnoma"
            className="-mt-6 flex flex-col items-center gap-1.5 rounded-3xl border px-5 py-5 text-center"
            style={{ borderColor: t.line, background: t.surface, fontFamily: "var(--font-manrope)" }}
          >
            <span className="text-[13px]" style={{ color: t.muted }}>Bu taklifnoma <b style={{ color: t.ink }}>Xizmatdamiz24.uz</b> da 2 daqiqada yasaldi</span>
            <span className="text-[15px] font-bold" style={{ color: t.accent }}>O‘z taklifnomangizni bepul yarating →</span>
          </Link>
        )}
      </div>
    </div>
  );
}

/* ───────── pieces ───────── */

function HeroFrame({ t }: { t: Theme }) {
  if (t.frame === "floral")
    return (
      <div className="pointer-events-none absolute bottom-0 left-1/2 w-[130%] max-w-[700px] -translate-x-1/2 opacity-90">
        <FloralSprig leaf={t.leaf ?? "#93a38a"} flower={t.accent} flip className="block w-full" />
      </div>
    );
  return (
    <div className="pointer-events-none absolute inset-0">
      <FrameArt t={t} u="4px" />
    </div>
  );
}

function TopOrnament({ t }: { t: Theme }) {
  const w = TOP_ART_WIDTH[t.ornament];
  if (!w) return <div className="h-px w-12" style={{ background: t.ink }} />;
  return (
    <div style={{ width: Math.min(260, w * 6) }}>
      <TopArt t={t} className="block w-full" />
    </div>
  );
}

function SectionDivider({ t }: { t: Theme }) {
  return <DividerArt t={t} style={{ width: 200, fontSize: 26 }} />;
}

function HeroNames({ t, f, groom, bride }: { t: Theme; f: FontDef; groom: string; bride: string }) {
  const k = f.scale;
  if (f.style === "script")
    return (
      <h1 className="flex flex-col items-center leading-[0.95]" style={{ fontFamily: f.css, color: t.ink }}>
        <span style={{ fontSize: 84 * k }}>{groom}</span>
        <span className="my-1" style={{ fontSize: 40 * k, color: t.accent }}>&amp;</span>
        <span style={{ fontSize: 84 * k }}>{bride}</span>
      </h1>
    );
  if (f.style === "caps" || f.style === "sans")
    return (
      <h1 className="flex flex-col items-center gap-2" style={{ fontFamily: f.css, color: t.ink }}>
        <span className="uppercase leading-none" style={{ fontSize: 50 * k, letterSpacing: f.style === "sans" ? "0.2em" : "0.12em", fontWeight: f.style === "sans" ? 600 : 400 }}>{groom}</span>
        <span className="text-[44px] leading-none" style={{ fontFamily: "var(--font-vibes)", color: t.accent }}>&amp;</span>
        <span className="uppercase leading-none" style={{ fontSize: 50 * k, letterSpacing: f.style === "sans" ? "0.2em" : "0.12em", fontWeight: f.style === "sans" ? 600 : 400 }}>{bride}</span>
      </h1>
    );
  return (
    <h1 className="flex flex-col items-center" style={{ fontFamily: f.css, color: t.ink }}>
      <span className="font-medium leading-[0.95] tracking-tight" style={{ fontSize: 70 * k }}>{groom}</span>
      <span className="text-[80px] italic leading-[0.8]" style={{ fontFamily: "var(--font-cormorant)", color: t.accent }}>&amp;</span>
      <span className="font-medium leading-[0.95] tracking-tight" style={{ fontSize: 70 * k }}>{bride}</span>
    </h1>
  );
}

function SectionTitle({ t, f, children, sub }: { t: Theme; f: FontDef; children: ReactNode; sub?: string }) {
  const script = f.style === "script";
  return (
    <div className="flex flex-col items-center gap-2 text-center">
      <h2
        className="leading-none"
        style={{
          fontFamily: f.css,
          fontSize: script ? 48 * f.scale : 28,
          letterSpacing: script ? undefined : "0.12em",
          textTransform: f.style === "caps" || f.style === "sans" ? "uppercase" : undefined,
          fontStyle: f.style === "serif" ? "italic" : undefined,
          color: t.ink,
        }}
      >
        {children}
      </h2>
      {sub && <p className="max-w-sm text-[16px] italic" style={{ color: t.muted, fontFamily: t.bodyFont }}>{sub}</p>}
    </div>
  );
}

function Countdown({ t, date, time }: { t: Theme; date: Date; time: string }) {
  const target = (() => {
    const [h, m] = (time || "00:00").split(":").map(Number);
    // Tashkent is UTC+5
    return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), (h || 0) - 5, m || 0);
  })();
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const first = setTimeout(() => setNow(Date.now()), 0);
    const i = setInterval(() => setNow(Date.now()), 1000);
    return () => {
      clearTimeout(first);
      clearInterval(i);
    };
  }, []);
  const diff = Math.max(0, target - (now ?? target));
  const parts = [
    { v: Math.floor(diff / 86_400_000), l: "kun" },
    { v: Math.floor((diff / 3_600_000) % 24), l: "soat" },
    { v: Math.floor((diff / 60_000) % 60), l: "daqiqa" },
    { v: Math.floor((diff / 1000) % 60), l: "soniya" },
  ];
  return (
    <div className="grid w-full grid-cols-4 gap-2 sm:gap-3">
      {parts.map((p) => (
        <div key={p.l} className="flex flex-col items-center rounded-2xl border py-4" style={{ borderColor: t.line, background: t.surface }}>
          <span className="text-[34px] font-semibold leading-none tnum" style={{ fontFamily: t.displayFont, color: t.ink }}>
            {now === null ? "–" : String(p.v).padStart(2, "0")}
          </span>
          <span className="mt-1.5 text-[11px] uppercase tracking-[0.18em]" style={{ color: t.muted }}>{p.l}</span>
        </div>
      ))}
    </div>
  );
}

function MiniCalendar({ t, date }: { t: Theme; date: Date }) {
  const y = date.getUTCFullYear();
  const m = date.getUTCMonth();
  const first = new Date(Date.UTC(y, m, 1)).getUTCDay(); // 0=Sun
  const offset = (first + 6) % 7; // Monday first
  const days = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  const cells = [...Array(offset).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
  return (
    <div className="w-full max-w-[340px] text-center">
      <div className="mb-3 text-[15px] uppercase tracking-[0.25em]" style={{ fontFamily: t.displayFont, color: t.accent }}>
        {MONTHS[m]} {y}
      </div>
      <div className="grid grid-cols-7 gap-y-1.5 text-[13px]">
        {["Du", "Se", "Ch", "Pa", "Ju", "Sh", "Ya"].map((d) => (
          <span key={d} className="pb-1 text-[11px] font-semibold uppercase" style={{ color: t.muted }}>{d}</span>
        ))}
        {cells.map((d, i) => (
          <span key={i} className="relative grid h-9 place-items-center tnum" style={{ color: d === date.getUTCDate() ? (t.dark ? t.bg : "#fff") : t.ink }}>
            {d === date.getUTCDate() && (
              <svg viewBox="0 0 24 24" className="absolute size-10" style={{ color: t.accent }}>
                <path fill="currentColor" d="M12 21s-7.5-4.6-9.6-9.2C.9 8.5 3 5 6.4 5c2 0 3.5 1.2 4.3 2.6h2.6C14.1 6.2 15.6 5 17.6 5 21 5 23.1 8.5 21.6 11.8 19.5 16.4 12 21 12 21z" />
              </svg>
            )}
            <span className="relative font-semibold">{d ?? ""}</span>
          </span>
        ))}
      </div>
      <div className="mt-2 text-[13px] capitalize" style={{ color: t.muted }}>{WEEKDAYS[date.getUTCDay()]}</div>
    </div>
  );
}

function EventBlock({ t, e, preview }: { t: Theme; e: CardEvent; preview: boolean }) {
  const d = e.date ? new Date(e.date) : null;
  const has = e.lat !== null && e.lng !== null;
  return (
    <div className="overflow-hidden rounded-3xl border" style={{ borderColor: t.line, background: t.surface }}>
      <div className="flex items-start gap-5 p-5 sm:p-6">
        <div className="shrink-0 text-center">
          <div className="text-[38px] font-semibold leading-none tnum" style={{ fontFamily: t.displayFont, color: t.accent }}>{e.time ?? "—"}</div>
          {d && <div className="mt-1.5 text-[11px] uppercase tracking-[0.16em]" style={{ color: t.muted }}>{d.getUTCDate()} {MONTHS[d.getUTCMonth()]}</div>}
        </div>
        <div className="min-w-0 border-l pl-5" style={{ borderColor: t.line }}>
          <div className="text-[24px] font-semibold leading-tight" style={{ fontFamily: t.displayFont }}>{e.title}</div>
          {e.placeName && <div className="mt-1.5 text-[15px] font-semibold" style={{ fontFamily: "var(--font-manrope)" }}>{e.placeName}</div>}
          {e.address && (
            <div className="mt-1 flex items-start gap-1.5 text-[14px]" style={{ color: t.muted, fontFamily: "var(--font-manrope)" }}>
              <MapPin className="mt-0.5 size-4 shrink-0" style={{ color: t.accent }} />
              {e.address}
            </div>
          )}
        </div>
      </div>
      {has && (
        <>
          <div className="relative h-44 border-y" style={{ borderColor: t.line }}>
            {preview ? (
              <div className="grid size-full place-items-center bg-[#e9e4da] text-[12px] text-[#7d776f]">Xarita</div>
            ) : (
              <Map lat={e.lat} lng={e.lng} interactive={false} zoom={15} />
            )}
          </div>
          <div className="grid grid-cols-2 gap-px" style={{ background: t.line }}>
            <MapButton t={t} href={yandexMapUrl(e.lat!, e.lng!)} label="Yandex xarita" />
            <MapButton t={t} href={googleMapUrl(e.lat!, e.lng!)} label="Google Maps" />
          </div>
        </>
      )}
      {!has && e.mapUrl && (
        <div className="border-t" style={{ borderColor: t.line }}>
          <MapButton t={t} href={e.mapUrl} label="Xaritada ochish" />
        </div>
      )}
    </div>
  );
}

function MapButton({ t, href, label }: { t: Theme; href: string; label: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener"
      className="flex h-12 items-center justify-center gap-2 text-[13.5px] font-bold transition hover:opacity-80"
      style={{ background: t.surface, color: t.ink, fontFamily: "var(--font-manrope)" }}
    >
      <Navigation className="size-4" style={{ color: t.accent }} />
      {label}
    </a>
  );
}

function fieldStyle(t: Theme): CSSProperties {
  return { borderColor: t.line, background: t.dark ? "rgba(0,0,0,0.25)" : "#fff", color: t.ink, fontFamily: "var(--font-manrope)" };
}
const fieldCls = "h-12 w-full rounded-xl border px-4 text-[15px] outline-none transition focus:ring-2 placeholder:opacity-50";

function SubmitBtn({ t, pending, children, disabled }: { t: Theme; pending: boolean; children: ReactNode; disabled?: boolean }) {
  return (
    <button
      type="submit"
      disabled={pending || disabled}
      className="flex h-12 w-full items-center justify-center gap-2 rounded-xl text-[15px] font-bold transition hover:opacity-90 disabled:opacity-60"
      style={{ background: t.btnBg, color: t.btnInk, fontFamily: "var(--font-manrope)" }}
    >
      {pending && <Loader2 className="size-4 animate-spin" />}
      {children}
    </button>
  );
}

function Thanks({ t, title, text }: { t: Theme; title: string; text: string }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-3xl border p-8 text-center" style={{ borderColor: t.line, background: t.surface }}>
      <span className="grid size-12 place-items-center rounded-full" style={{ background: t.btnBg, color: t.btnInk }}>
        <Check className="size-6" />
      </span>
      <div className="text-[26px] font-semibold" style={{ fontFamily: t.displayFont }}>{title}</div>
      <p className="text-[14px]" style={{ color: t.muted, fontFamily: "var(--font-manrope)" }}>{text}</p>
    </div>
  );
}

function RsvpForm({ t, slug, preview, guestName, guestCode }: { t: Theme; slug: string; preview: boolean; guestName?: string | null; guestCode?: string | null }) {
  const [state, action, pending] = useActionState<PublicState, FormData>(submitRsvp.bind(null, slug), undefined);
  const [attending, setAttending] = useState<"yes" | "no">("yes");
  if (state?.ok)
    return (
      <Thanks
        t={t}
        title={attending === "yes" ? "Rahmat, kutamiz!" : "Javobingiz uchun rahmat"}
        text={attending === "yes" ? "Javobingiz kelin-kuyovga yetkazildi." : "Sizni sog‘inib qolamiz. Tilaklaringiz uchun rahmat!"}
      />
    );
  return (
    <form action={action} className="flex flex-col gap-3 rounded-3xl border p-5 sm:p-6" style={{ borderColor: t.line, background: t.surface }}>
      <input name="guestName" required placeholder="Ism va familiyangiz" defaultValue={guestName ?? ""} className={fieldCls} style={fieldStyle(t)} />
      {guestCode && <input type="hidden" name="g" value={guestCode} />}
      <input type="hidden" name="attending" value={attending} />
      <div className="grid grid-cols-2 gap-2 rounded-xl p-1" style={{ background: t.accentSoft, fontFamily: "var(--font-manrope)" }}>
        {(
          [
            ["yes", "Albatta boraman"],
            ["no", "Afsuski, bora olmayman"],
          ] as const
        ).map(([v, l]) => (
          <button
            key={v}
            type="button"
            onClick={() => setAttending(v)}
            className="h-11 rounded-lg text-[13.5px] font-bold transition"
            style={attending === v ? { background: t.dark ? t.accent : "#fff", color: t.dark ? t.bg : t.ink, boxShadow: "0 1px 3px rgb(0 0 0/.1)" } : { color: t.muted }}
          >
            {l}
          </button>
        ))}
      </div>
      {attending === "yes" && (
        <div className="grid grid-cols-2 gap-3">
          <select name="people" defaultValue="1" className={fieldCls} style={fieldStyle(t)} aria-label="Necha kishi">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <option key={n} value={n}>{n} kishi</option>
            ))}
          </select>
          <select name="side" defaultValue="" className={fieldCls} style={fieldStyle(t)} aria-label="Tomon">
            <option value="">Qaysi tomondan?</option>
            <option value="kuyov">Kuyov tomoni</option>
            <option value="kelin">Kelin tomoni</option>
          </select>
        </div>
      )}
      <textarea name="message" rows={3} placeholder="Tilaklaringiz (ixtiyoriy)" className={cn(fieldCls, "h-auto py-3")} style={fieldStyle(t)} />
      {state?.error && <p className="text-[13px] font-semibold text-[#b5484f]">{state.error}</p>}
      <SubmitBtn t={t} pending={pending} disabled={preview}>Javobni yuborish</SubmitBtn>
    </form>
  );
}

function GiftBlock({ t, slug, gifts, preview }: { t: Theme; slug: string; gifts: GiftSettings; preview: boolean; dark?: boolean }) {
  const [state, action, pending] = useActionState<PublicState, FormData>(submitGift.bind(null, slug), undefined);
  const [amount, setAmount] = useState("");
  const copy = async () => {
    if (!gifts.giftCardNumber) return;
    await navigator.clipboard.writeText(gifts.giftCardNumber.replace(/\s/g, ""));
    toast.success("Karta raqami nusxalandi");
  };
  const card = gifts.giftCardNumber?.replace(/\s/g, "").replace(/(\d{4})(?=\d)/g, "$1 ");

  return (
    <div className="flex flex-col gap-4">
      {card && (
        <div
          className="relative overflow-hidden rounded-3xl p-6 text-white shadow-[0_20px_40px_-20px_rgb(0_0_0/0.5)]"
          style={{ background: t.cardGrad }}
        >
          <div className="absolute -right-8 -top-8 size-40 rounded-full bg-white/10" />
          <div className="absolute -bottom-16 right-10 size-40 rounded-full bg-white/5" />
          <div className="relative flex items-center justify-between">
            <Gift className="size-6 opacity-80" />
            <span className="text-[11px] font-bold uppercase tracking-[0.2em] opacity-70" style={{ fontFamily: "var(--font-manrope)" }}>To‘yona uchun</span>
          </div>
          <div className="relative mt-8 text-[22px] font-bold tracking-[0.08em] tnum sm:text-[24px]" style={{ fontFamily: "var(--font-manrope)" }}>{card}</div>
          <div className="relative mt-3 flex items-end justify-between gap-3">
            <div className="text-[13px] uppercase tracking-wider opacity-80" style={{ fontFamily: "var(--font-manrope)" }}>{gifts.giftCardHolder}</div>
            <button
              onClick={copy}
              type="button"
              className="flex h-9 items-center gap-1.5 rounded-full bg-white/15 px-3.5 text-[12.5px] font-bold backdrop-blur transition hover:bg-white/25"
              style={{ fontFamily: "var(--font-manrope)" }}
            >
              <Copy className="size-3.5" /> Nusxalash
            </button>
          </div>
        </div>
      )}

      {gifts.giftPayLink && (
        <div className="flex items-center gap-4 rounded-3xl border p-4" style={{ borderColor: t.line, background: t.surface }}>
          <div className="w-24 shrink-0 rounded-xl bg-white p-2">
            <QrSvg value={gifts.giftPayLink} color="#111" className="block w-full" />
          </div>
          <div className="min-w-0 flex-1" style={{ fontFamily: "var(--font-manrope)" }}>
            <div className="text-[14px] font-bold">Click / Payme orqali</div>
            <div className="mb-3 text-[12.5px]" style={{ color: t.muted }}>QR kodni skanerlang yoki tugmani bosing</div>
            <a
              href={gifts.giftPayLink}
              target="_blank"
              rel="noopener"
              className="inline-flex h-10 items-center gap-1.5 rounded-xl px-4 text-[13px] font-bold"
              style={{ background: t.btnBg, color: t.btnInk }}
            >
              To‘lov sahifasi <ExternalLink className="size-3.5" />
            </a>
          </div>
        </div>
      )}

      {state?.ok ? (
        <Thanks t={t} title="Rahmat!" text="Tilagingiz kelin-kuyovga yetkazildi." />
      ) : (
        <form action={action} className="flex flex-col gap-3 rounded-3xl border p-5 sm:p-6" style={{ borderColor: t.line, background: t.surface }}>
          <div className="text-center text-[15px] font-bold" style={{ fontFamily: "var(--font-manrope)" }}>Tilak qoldiring</div>
          <input name="guestName" required placeholder="Ismingiz" className={fieldCls} style={fieldStyle(t)} />
          <input
            name="amount"
            inputMode="numeric"
            value={amount}
            onChange={(e) => setAmount(e.target.value ? formatNumber(parseNumber(e.target.value)) : "")}
            placeholder="Yuborgan to‘yona summasi (ixtiyoriy)"
            className={cn(fieldCls, "tnum")}
            style={fieldStyle(t)}
          />
          <textarea name="message" rows={3} placeholder="Kelin-kuyovga tilaklaringiz" className={cn(fieldCls, "h-auto py-3")} style={fieldStyle(t)} />
          {state?.error && <p className="text-[13px] font-semibold text-[#b5484f]">{state.error}</p>}
          <SubmitBtn t={t} pending={pending} disabled={preview}>Yuborish</SubmitBtn>
        </form>
      )}
    </div>
  );
}

/* ───────── opening curtain + music ───────── */

function OpeningCurtain({
  t,
  f,
  data,
  personal,
  slug,
  musicTrack,
}: {
  t: Theme;
  f: FontDef;
  data: CardData;
  personal?: { name: string; code: string | null } | null;
  slug: string;
  musicTrack: string | null;
}) {
  const [state, setState] = useState<"closed" | "opening" | "open">("closed");
  const [playing, setPlaying] = useState(false);
  const player = useRef<MusicPlayer | null>(null);

  useEffect(() => {
    void fetch("/api/t/view", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ slug, g: personal?.code ?? undefined }) }).catch(() => {});
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = "";
      player.current?.stop();
    };
  }, [slug, personal?.code]);

  const open = () => {
    if (state !== "closed") return;
    setState("opening");
    if (musicTrack) {
      player.current = playMusic(musicTrack);
      setPlaying(!!player.current);
    }
    window.setTimeout(() => {
      setState("open");
      document.documentElement.style.overflow = "";
    }, 1250);
  };
  const toggle = () => {
    if (playing) {
      player.current?.stop();
      player.current = null;
      setPlaying(false);
    } else if (musicTrack) {
      player.current = playMusic(musicTrack);
      setPlaying(!!player.current);
    }
  };

  const half = (side: "l" | "r"): CSSProperties => ({
    position: "absolute",
    top: 0,
    bottom: 0,
    width: "50.5%",
    [side === "l" ? "left" : "right"]: 0,
    background: t.bg,
    backgroundImage: t.bgImage,
    transition: "transform 1.2s cubic-bezier(.7,0,.25,1)",
    transform: state === "closed" ? "translateX(0)" : `translateX(${side === "l" ? "-102%" : "102%"})`,
    boxShadow: side === "l" ? "inset -18px 0 30px -24px rgb(0 0 0/.35)" : "inset 18px 0 30px -24px rgb(0 0 0/.35)",
  });
  const initials = `${data.groomName.trim()[0] ?? ""}${data.brideName.trim()[0] ?? ""}`;

  return (
    <>
      {state !== "open" && (
        <div className="fixed inset-0 z-[100] overflow-hidden" aria-modal role="dialog">
          <div style={half("l")} />
          <div style={half("r")} />
          <div className="pointer-events-none absolute inset-0" style={{ opacity: state === "closed" ? 1 : 0, transition: "opacity .5s" }}>
            <FrameArt t={t} u="4px" />
          </div>
          <div
            className="absolute inset-0 flex flex-col items-center justify-center gap-7 px-8 text-center"
            style={{ opacity: state === "closed" ? 1 : 0, transform: state === "closed" ? "scale(1)" : "scale(1.06)", transition: "opacity .55s, transform .9s" }}
          >
            {personal?.name ? (
              <div className="max-w-[320px] text-[22px] leading-snug" style={{ fontFamily: t.bodyFont, fontStyle: "italic", color: t.headColor }}>
                Hurmatli {personal.name}!
              </div>
            ) : (
              <div className="text-[12px] uppercase tracking-[0.3em]" style={{ color: t.headColor, fontFamily: t.headlineFont }}>Sizga taklifnoma</div>
            )}
            <div
              className="grid size-[124px] place-items-center rounded-full"
              style={{ background: t.accent, color: t.dark ? t.bg : "#fff", boxShadow: `0 0 0 6px ${t.accentSoft}, 0 18px 40px -16px rgb(0 0 0/.45)` }}
            >
              <span style={{ fontFamily: f.style === "script" ? f.css : "var(--font-vibes)", fontSize: 46, lineHeight: 1 }}>{initials}</span>
            </div>
            <div style={{ fontFamily: f.css, color: t.ink, fontSize: f.style === "script" ? 44 * f.scale : 26, letterSpacing: f.style === "script" ? undefined : "0.1em", textTransform: f.style === "caps" || f.style === "sans" ? "uppercase" : undefined }}>
              {data.groomName} &amp; {data.brideName}
            </div>
            <button
              onClick={open}
              className="flex h-14 items-center gap-2 rounded-2xl px-7 text-[16px] font-bold shadow-lg transition active:scale-[0.98]"
              style={{ background: t.btnBg, color: t.btnInk, fontFamily: "var(--font-manrope)" }}
            >
              <MailOpen className="size-5" /> Taklifnomani ochish
            </button>
            {musicTrack && (
              <span className="flex items-center gap-1.5 text-[12px]" style={{ color: t.muted, fontFamily: "var(--font-manrope)" }}>
                <Music className="size-3.5" /> musiqa bilan
              </span>
            )}
          </div>
        </div>
      )}
      {state === "open" && musicTrack && (
        <button
          onClick={toggle}
          aria-label={playing ? "Musiqani o‘chirish" : "Musiqani yoqish"}
          className="fixed bottom-5 right-5 z-50 grid size-12 place-items-center rounded-full shadow-lg ring-1 transition active:scale-95"
          style={{ background: t.surface, color: t.accent, borderColor: t.line, marginBottom: "env(safe-area-inset-bottom)" }}
        >
          {playing ? <Volume2 className="size-5 animate-pulse" /> : <VolumeX className="size-5" />}
        </button>
      )}
    </>
  );
}
