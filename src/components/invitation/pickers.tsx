"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Check, ImagePlus, Loader2, Pause, Play, Trash2, VolumeX } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { InvitationCard } from "./card";
import { FONTS } from "./fonts";
import { MUSIC_TRACKS } from "./music-tracks";
import { playMusic, type MusicPlayer } from "./music-player";
import { THEME_LIST, type Theme } from "./templates";
import type { CardData } from "./types";

export const HEADLINES = [
  "Nikoh to‘yimizga taklif etamiz",
  "Sizni to‘yimizda kutib qolamiz",
  "Baxtli kunimizga marhamat",
  "Farzandlarimizning nikoh to‘yiga taklif",
  "Qalblarimiz bir bo‘ladigan kun",
  "Nikoh oqshomiga taklifnoma",
];

export const MESSAGE_PRESETS = [
  {
    id: "samimiy",
    label: "Samimiy",
    text: "Hayotimizdagi eng baxtli kunni siz bilan birga nishonlashni istaymiz. Marhamat qilib, to‘yimizning aziz mehmoni bo‘ling!",
  },
  {
    id: "iliq",
    label: "Iliq",
    text: "Ikki yurak bir bo‘lib, yangi oila qurayotgan shu quvonchli kunda sizni yonimizda ko‘rishni chin dildan istaymiz. Kelishingiz biz uchun eng katta sovg‘a!",
  },
  {
    id: "rasmiy",
    label: "Rasmiy",
    text: "Hurmatli mehmon! Farzandlarimizning nikoh to‘yiga bag‘ishlangan tantanali oqshomga sizni oilangiz bilan taklif etamiz.",
  },
  {
    id: "otaona",
    label: "Ota-onalar nomidan",
    text: "Aziz qadrdonlarimiz! Farzandlarimizning baxtli hayot sari qo‘yayotgan ilk qadamiga guvoh bo‘lishingizni so‘raymiz. Dasturxonimiz to‘kin, qalbimiz sizga ochiq.",
  },
  {
    id: "sheriy",
    label: "She’riy",
    text: "Ikki qalb bir bo‘lib, ikki oila qo‘shilar,\nShu quvonchli kunda siz ham yonimizda bo‘ling.\nDasturxonimiz to‘kin, dilimiz ochiq — marhamat!",
  },
  {
    id: "qisqa",
    label: "Qisqa",
    text: "To‘yimizda sizni ko‘rishdan baxtiyor bo‘lamiz!",
  },
] as const;

export function TemplateGrid({ data, value, onChange }: { data: CardData; value: string; onChange: (id: string) => void }) {
  return (
    <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
      {THEME_LIST.map((t) => (
        <button
          key={t.id}
          type="button"
          onClick={() => onChange(t.id)}
          className={cn("overflow-hidden rounded-2xl text-left ring-1 transition active:scale-[0.97]", value === t.id ? "ring-[3px] ring-brand" : "ring-line")}
        >
          <InvitationCard data={{ ...data, photoUrl: null }} template={t.id} side="front" ratio={148 / 210} />
          <div className="flex items-center justify-between gap-1 bg-surface px-2 py-1.5 text-[12.5px] font-bold">
            <span className="truncate">{t.name}</span>
            {value === t.id && <Check className="size-3.5 shrink-0 text-brand" />}
          </div>
        </button>
      ))}
    </div>
  );
}

export function FontGrid({ theme, names, value, onChange }: { theme: Theme; names: string; value: string; onChange: (id: string) => void }) {
  return (
    <div className="grid grid-cols-2 gap-2.5">
      <FontBtn active={value === "auto"} onClick={() => onChange("auto")} label="Shablonga mos" bg={theme.bg} ink={theme.ink}>
        <span className="text-[13px] font-semibold opacity-70">avtomatik</span>
      </FontBtn>
      {FONTS.map((f) => (
        <FontBtn key={f.id} active={value === f.id} onClick={() => onChange(f.id)} label={f.label} bg={theme.bg} ink={theme.ink}>
          <span
            style={{
              fontFamily: f.css,
              fontSize: (f.style === "script" ? 25 : f.style === "serif" ? 21 : 15) * f.scale,
              textTransform: f.style === "caps" || f.style === "sans" ? "uppercase" : undefined,
              letterSpacing: f.style === "caps" || f.style === "sans" ? "0.08em" : undefined,
              fontWeight: f.style === "sans" ? 600 : undefined,
            }}
            className="block max-w-full truncate leading-tight"
          >
            {names}
          </span>
        </FontBtn>
      ))}
    </div>
  );
}

function FontBtn({ active, onClick, label, bg, ink, children }: { active: boolean; onClick: () => void; label: string; bg: string; ink: string; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} className={cn("flex flex-col overflow-hidden rounded-2xl text-left ring-1 transition active:scale-[0.97]", active ? "ring-[3px] ring-brand" : "ring-line")}>
      <span className="flex h-16 items-center justify-center px-2 text-center" style={{ background: bg, color: ink }}>
        {children}
      </span>
      <span className="flex items-center justify-between bg-surface px-2.5 py-1.5 text-[12.5px] font-bold">
        {label}
        {active && <Check className="size-3.5 text-brand" />}
      </span>
    </button>
  );
}

/** Resize to max 1200px and JPEG-compress in the browser before upload. */
async function compress(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file).catch(() => null);
  if (!bmp) return file;
  const k = Math.min(1, 1200 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * k);
  c.height = Math.round(bmp.height * k);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise((res) => c.toBlob((b) => res(b ?? file), "image/jpeg", 0.85));
}

export function PhotoPicker({ value, onChange }: { value: string | null | undefined; onChange: (url: string | null) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  async function pick(file: File) {
    setBusy(true);
    try {
      const blob = await compress(file);
      const fd = new FormData();
      fd.append("file", new File([blob], "photo.jpg", { type: "image/jpeg" }));
      const r = await fetch("/api/upload", { method: "POST", body: fd });
      const j = (await r.json()) as { url?: string; error?: string };
      if (!r.ok || !j.url) throw new Error(j.error ?? "Yuklab bo‘lmadi");
      onChange(j.url);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Yuklab bo‘lmadi");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="flex items-center gap-4">
      <button
        type="button"
        onClick={() => input.current?.click()}
        className="relative grid h-[120px] w-24 shrink-0 place-items-center overflow-hidden rounded-t-full rounded-b-xl border-2 border-dashed border-gold/60 bg-gold-50 text-gold"
      >
        {busy ? (
          <Loader2 className="size-6 animate-spin" />
        ) : value ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={value} alt="" className="absolute inset-0 size-full object-cover" />
        ) : (
          <ImagePlus className="size-7" />
        )}
      </button>
      <div className="flex min-w-0 flex-col gap-2">
        <div className="text-[15px] font-bold">Kelin-kuyov surati</div>
        <p className="text-[13px] leading-snug text-muted">Ravoq shaklidagi ramkada chiqadi. Ixtiyoriy.</p>
        <div className="flex gap-2">
          <button type="button" onClick={() => input.current?.click()} className="h-10 rounded-xl bg-brand px-4 text-[14px] font-bold text-white active:scale-[0.98]">
            {value ? "Almashtirish" : "Rasm tanlash"}
          </button>
          {value && (
            <button type="button" onClick={() => onChange(null)} className="grid size-10 place-items-center rounded-xl bg-line-2 text-muted" aria-label="Rasmni olib tashlash">
              <Trash2 className="size-4" />
            </button>
          )}
        </div>
      </div>
      <input
        ref={input}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void pick(f);
          e.target.value = "";
        }}
      />
    </div>
  );
}

export function MusicPicker({ value, onChange }: { value: string | null | undefined; onChange: (id: string | null) => void }) {
  const player = useRef<MusicPlayer | null>(null);
  const [playing, setPlaying] = useState<string | null>(null);
  useEffect(() => () => player.current?.stop(), []);
  const toggle = (id: string) => {
    player.current?.stop();
    player.current = null;
    if (playing === id) return setPlaying(null);
    player.current = playMusic(id);
    setPlaying(id);
  };
  return (
    <div className="flex flex-col gap-2">
      <div className="text-[15px] font-bold">Fon musiqasi</div>
      <button
        type="button"
        onClick={() => onChange(null)}
        className={cn("flex h-14 items-center gap-3 rounded-2xl px-4 text-left ring-1 transition", !value ? "bg-brand-50 ring-2 ring-brand" : "bg-surface ring-line")}
      >
        <VolumeX className="size-5 text-muted" />
        <span className="flex-1 text-[15px] font-bold">Musiqasiz</span>
        {!value && <Check className="size-4 text-brand" />}
      </button>
      {MUSIC_TRACKS.map((m) => (
        <div key={m.id} className={cn("flex h-14 items-center gap-3 rounded-2xl pl-2 pr-4 ring-1 transition", value === m.id ? "bg-brand-50 ring-2 ring-brand" : "bg-surface ring-line")}>
          <button type="button" onClick={() => toggle(m.id)} className="grid size-10 shrink-0 place-items-center rounded-xl bg-gold-50 text-gold" aria-label={playing === m.id ? "To‘xtatish" : "Eshitish"}>
            {playing === m.id ? <Pause className="size-5" /> : <Play className="size-5" />}
          </button>
          <button type="button" onClick={() => onChange(m.id)} className="flex min-w-0 flex-1 items-center gap-2 text-left">
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-bold">{m.label}</span>
              <span className="block truncate text-[12.5px] text-muted">{m.hint}</span>
            </span>
            {value === m.id && <Check className="size-4 shrink-0 text-brand" />}
          </button>
        </div>
      ))}
    </div>
  );
}

/* ───────── text panel (headline, message, “from whom”) ───────── */

export type HostMode = "couple" | "families" | "parents" | "custom" | "none";

export function coupleHosts(groom: string, bride: string) {
  const g = groom.trim();
  const b = bride.trim();
  return g && b ? `Hurmat bilan, ${g} va ${b}` : "";
}

function guessMode(hosts: string | null | undefined, groom: string, bride: string): HostMode {
  const h = (hosts ?? "").trim();
  if (!h) return "none";
  if (h === coupleHosts(groom, bride)) return "couple";
  if (/ oilalari$| oilasi$/.test(h)) return "families";
  if (/^Hurmat bilan, ota-onalari/.test(h)) return "parents";
  return "custom";
}

const HOST_MODES: { id: HostMode; label: string }[] = [
  { id: "couple", label: "Kelin-kuyovdan" },
  { id: "families", label: "Oilalar nomidan" },
  { id: "parents", label: "Ota-onalardan" },
  { id: "custom", label: "O‘zim yozaman" },
  { id: "none", label: "Yozilmasin" },
];

const chip = (active: boolean) => cn("rounded-full px-3.5 py-2 text-[13.5px] font-semibold transition", active ? "bg-brand text-white" : "bg-surface ring-1 ring-line");
const inputCls = "h-12 w-full rounded-xl border border-line bg-surface px-3.5 text-[16px] outline-none focus:border-brand";

export function TextPanel({
  headline,
  message,
  hosts,
  groom,
  bride,
  onChange,
  mode: modeProp,
  onModeChange,
}: {
  headline: string;
  message: string;
  hosts: string | null;
  groom: string;
  bride: string;
  onChange: (p: { headline?: string; message?: string; hosts?: string }) => void;
  /** controlled mode (landing keeps it in its draft); otherwise guessed from the text */
  mode?: HostMode;
  onModeChange?: (m: HostMode) => void;
}) {
  const [ownMode, setOwnMode] = useState<HostMode>(() => guessMode(hosts, groom, bride));
  const mode = modeProp ?? ownMode;
  const setMode = (m: HostMode) => (onModeChange ? onModeChange(m) : setOwnMode(m));
  const [fam, setFam] = useState(() => {
    const m = (hosts ?? "").match(/^Hurmat bilan, (.+?) va (.+?) oilalari$/);
    return { a: m?.[1] ?? "", b: m?.[2] ?? "" };
  });
  const [parents, setParents] = useState(() => (hosts ?? "").replace(/^Hurmat bilan, ota-onalari:?\s*/, ""));

  // “Kelin-kuyovdan” follows the names as they are typed
  const couple = coupleHosts(groom, bride);
  useEffect(() => {
    if (mode === "couple" && couple && couple !== hosts) onChange({ hosts: couple });
  }, [mode, couple, hosts, onChange]);

  const pickMode = (m: HostMode) => {
    setMode(m);
    if (m === "couple") onChange({ hosts: couple });
    if (m === "none") onChange({ hosts: "" });
    if (m === "families") onChange({ hosts: fam.a || fam.b ? familiesText(fam.a, fam.b) : "" });
    if (m === "parents") onChange({ hosts: parents ? `Hurmat bilan, ota-onalari: ${parents}` : "" });
  };

  return (
    <div className="flex flex-col gap-5">
      <div>
        <div className="mb-2 text-[13.5px] font-semibold text-ink-2">Sarlavha</div>
        <div className="flex flex-wrap gap-2">
          {HEADLINES.map((h) => (
            <button key={h} type="button" onClick={() => onChange({ headline: h })} className={chip(headline === h)}>
              {h}
            </button>
          ))}
        </div>
        <input value={headline} onChange={(e) => onChange({ headline: e.target.value.slice(0, 120) })} spellCheck={false} className={cn(inputCls, "mt-2")} placeholder="O‘z sarlavhangiz" />
      </div>

      <div>
        <div className="mb-2 text-[13.5px] font-semibold text-ink-2">Taklif matni</div>
        <div className="mb-2 flex flex-wrap gap-2">
          {MESSAGE_PRESETS.map((m) => (
            <button key={m.id} type="button" onClick={() => onChange({ message: m.text })} className={cn(chip(message === m.text), "h-9 py-0")}>
              {m.label}
            </button>
          ))}
        </div>
        <textarea
          value={message}
          onChange={(e) => onChange({ message: e.target.value.slice(0, 600) })}
          rows={4}
          spellCheck={false}
          className="w-full rounded-xl border border-line bg-surface px-3.5 py-3 text-[15.5px] leading-relaxed outline-none focus:border-brand"
        />
      </div>

      <div>
        <div className="mb-2 text-[13.5px] font-semibold text-ink-2">Kimlardan</div>
        <div className="mb-2.5 flex flex-wrap gap-2">
          {HOST_MODES.map((m) => (
            <button key={m.id} type="button" onClick={() => pickMode(m.id)} className={chip(mode === m.id)}>
              {m.label}
            </button>
          ))}
        </div>
        {mode === "couple" && <Preview text={couple || "Avval kelin va kuyovning ismini yozing"} />}
        {mode === "families" && (
          <>
            <div className="grid grid-cols-2 gap-2">
              <input
                value={fam.a}
                spellCheck={false}
                placeholder="Karimovlar"
                className={inputCls}
                onChange={(e) => {
                  const f = { ...fam, a: e.target.value.slice(0, 40) };
                  setFam(f);
                  onChange({ hosts: familiesText(f.a, f.b) });
                }}
              />
              <input
                value={fam.b}
                spellCheck={false}
                placeholder="Rahimovlar"
                className={inputCls}
                onChange={(e) => {
                  const f = { ...fam, b: e.target.value.slice(0, 40) };
                  setFam(f);
                  onChange({ hosts: familiesText(f.a, f.b) });
                }}
              />
            </div>
            <div className="mt-1.5 text-[12.5px] text-muted">Kuyov va kelin oilasining familiyasi</div>
            {hosts && <Preview text={hosts} />}
          </>
        )}
        {mode === "parents" && (
          <>
            <input
              value={parents}
              spellCheck={false}
              placeholder="Rustam aka va Dilnoza opa Karimovlar"
              className={inputCls}
              onChange={(e) => {
                const v = e.target.value.slice(0, 90);
                setParents(v);
                onChange({ hosts: v ? `Hurmat bilan, ota-onalari: ${v}` : "" });
              }}
            />
            {hosts && <Preview text={hosts} />}
          </>
        )}
        {mode === "custom" && (
          <input value={hosts ?? ""} spellCheck={false} placeholder="Hurmat bilan, …" className={inputCls} onChange={(e) => onChange({ hosts: e.target.value.slice(0, 120) })} />
        )}
        {mode === "none" && <p className="text-[13px] text-muted">Taklifnomada “kimlardan” qatori chiqmaydi.</p>}
      </div>
    </div>
  );
}

function familiesText(a: string, b: string) {
  const x = a.trim();
  const y = b.trim();
  if (x && y) return `Hurmat bilan, ${x} va ${y} oilalari`;
  if (x || y) return `Hurmat bilan, ${x || y} oilasi`;
  return "";
}

function Preview({ text }: { text: string }) {
  return <div className="mt-2 rounded-xl bg-gold-50 px-3.5 py-2.5 text-[14px] italic text-ink-2 ring-1 ring-gold-100">{text}</div>;
}
