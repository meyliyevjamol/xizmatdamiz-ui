"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, Check, ChevronDown, Copy, Eye, Gift, ImageDown, ImagePlus, Loader2, Palette, PenLine, Send, Share2, Type } from "lucide-react";
import { toast } from "sonner";
import { saveInvitation, updateSlug, type InvitationInput } from "@/app/actions/wedding";
import type { CardData } from "@/components/invitation/types";
import { InvitationCard } from "@/components/invitation/card";
import { InvitationPage } from "@/components/invitation/invitation-page";
import { THEME_LIST, getTheme } from "@/components/invitation/templates";
import { MusicPicker, PhotoPicker, TextPanel } from "@/components/invitation/pickers";
import { FONTS } from "@/components/invitation/fonts";
import { Button } from "@/components/ui/button";
import { Field, Input, Switch } from "@/components/ui/field";
import { Sheet } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";


type Tab = "design" | "font" | "media" | "text" | "gift";
const TABS: { id: Tab; label: string; icon: typeof Palette }[] = [
  { id: "design", label: "Dizayn", icon: Palette },
  { id: "font", label: "Shrift", icon: Type },
  { id: "media", label: "Rasm", icon: ImagePlus },
  { id: "text", label: "Matn", icon: PenLine },
  { id: "gift", label: "To‘yona", icon: Gift },
];

export function InvitationEditor({
  weddingId,
  slug: initialSlug,
  initial,
  card,
  baseUrl,
  readOnly,
  hasTelegram,
  botUsername,
}: {
  weddingId: string;
  slug: string;
  initial: InvitationInput;
  card: CardData;
  baseUrl: string;
  readOnly?: boolean;
  hasTelegram: boolean;
  botUsername: string;
}) {
  const router = useRouter();
  const [v, setV] = useState<InvitationInput>(initial);
  const [slug, setSlug] = useState(initialSlug);
  const [slugDraft, setSlugDraft] = useState(initialSlug);
  const [status, setStatus] = useState<"idle" | "saving" | "saved">("idle");
  const [tab, setTab] = useState<Tab>("design");
  const [shareOpen, setShareOpen] = useState(false);
  const [tgOpen, setTgOpen] = useState(false);
  const [tgBusy, setTgBusy] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latest = useRef(v);

  const url = `${baseUrl}/t/${slug}`;
  const data = useMemo<CardData>(
    () => ({ ...card, headline: v.headline, message: v.message, hosts: v.hosts, url, fontId: v.fontId, photoUrl: v.photoUrl ?? null }),
    [card, v.headline, v.message, v.hosts, v.fontId, v.photoUrl, url],
  );
  const theme = getTheme(v.templateId);
  const missingDate = !card.weddingDate;
  const missingPlace = !card.events.some((e) => e.placeName || e.address);

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  /** Auto-save: every change is saved ~0.7s later. */
  const set = (p: Partial<InvitationInput>, immediate = false) => {
    if (readOnly) return;
    const next = { ...latest.current, ...p };
    latest.current = next;
    setV(next);
    setStatus("saving");
    if (timer.current) clearTimeout(timer.current);
    const run = async () => {
      try {
        await saveInvitation(weddingId, latest.current);
        setStatus("saved");
      } catch {
        setStatus("idle");
        toast.error("Saqlanmadi");
      }
    };
    if (immediate) void run();
    else timer.current = setTimeout(run, 700);
  };

  const publish = () =>
    start(async () => {
      const next = { ...latest.current, isPublished: true };
      latest.current = next;
      setV(next);
      await saveInvitation(weddingId, next);
      setStatus("saved");
      setShareOpen(true);
      router.refresh();
    });

  const copy = async () => {
    await navigator.clipboard.writeText(url);
    toast.success("Havola nusxalandi");
  };
  const shareText = `${card.groomName} va ${card.brideName}ning to‘yiga taklifnoma`;
  const nativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: shareText, url });
      } catch {}
    } else copy();
  };

  /** Bot sends the chosen file to the user's Telegram chat. Pending auto-save is flushed first. */
  const sendToBot = async (what: "pdf" | "png" | "story") => {
    setTgBusy(what);
    try {
      if (timer.current && !readOnly) {
        clearTimeout(timer.current);
        timer.current = null;
        await saveInvitation(weddingId, latest.current);
        setStatus("saved");
      }
      const q =
        what === "pdf"
          ? "kind=pdf&fmt=a5&bleed=1&marks=1&nup=0"
          : what === "png"
            ? "kind=png&fmt=a5&bleed=0&both=1"
            : "kind=png&fmt=story";
      const r = await fetch(`/api/export/${weddingId}?${q}&template=${encodeURIComponent(latest.current.templateId)}`, { method: "POST" });
      const j = (await r.json().catch(() => ({}))) as { error?: string };
      if (!r.ok) throw new Error(j.error ?? "Xatolik");
      setTgOpen(false);
      toast.success("Yuborildi! Telegram'da botni oching 📩");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Yuborib bo‘lmadi");
    } finally {
      setTgBusy(null);
    }
  };

  return (
    <div className="mx-auto grid max-w-5xl grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_400px]">
      <div className="flex min-w-0 flex-col gap-4">
        {/* Status */}
        <div className="flex items-center justify-between gap-3">
          <span className={cn("inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[13px] font-bold", v.isPublished ? "bg-ok-50 text-ok" : "bg-line-2 text-muted")}>
            <span className={cn("size-2 rounded-full", v.isPublished ? "bg-ok" : "bg-faint")} />
            {v.isPublished ? "E’lon qilingan" : "Qoralama"}
          </span>
          <span className="text-[13px] text-muted">
            {status === "saving" ? (
              <span className="inline-flex items-center gap-1"><Loader2 className="size-3.5 animate-spin" /> Saqlanmoqda…</span>
            ) : status === "saved" ? (
              <span className="inline-flex items-center gap-1 text-ok"><Check className="size-3.5" /> Saqlandi</span>
            ) : null}
          </span>
        </div>

        <button
          onClick={() => setTgOpen(true)}
          className="flex h-14 items-center justify-center gap-2.5 rounded-2xl bg-[#2aabee] text-[16px] font-bold text-white shadow-[0_10px_24px_-12px_#2aabee] transition active:scale-[0.99]"
        >
          <Send className="size-5" /> Telegram&apos;ga yuborish · PDF yoki PNG
        </button>

        {(missingDate || missingPlace) && (
          <Link href={missingDate ? `/kabinet/${weddingId}#sozlamalar` : `/kabinet/${weddingId}/tadbirlar`}>
            <div className="flex items-center gap-3 rounded-2xl bg-gold-50 p-3.5 ring-1 ring-gold-100">
              <AlertCircle className="size-5 shrink-0 text-gold" />
              <div className="min-w-0 flex-1 text-[14px]">
                <b>{missingDate ? "To‘y sanasi kiritilmagan" : "To‘y manzili kiritilmagan"}</b>
              </div>
              <span className="shrink-0 text-[14px] font-bold text-brand">Kiritish →</span>
            </div>
          </Link>
        )}

        {/* Big preview */}
        <div className="mx-auto w-full max-w-[270px] sm:max-w-[300px]">
          <div className="overflow-hidden rounded-2xl shadow-[0_24px_50px_-20px_rgb(29_26_22/0.45)] ring-1 ring-line">
            <InvitationCard data={data} template={v.templateId} side="front" ratio={148 / 210} />
          </div>
          <a href={`/t/${slug}`} target="_blank" className="mt-2.5 flex items-center justify-center gap-1.5 text-[14px] font-bold text-brand">
            <Eye className="size-4" /> To‘liq ko‘rish
          </a>
        </div>

        {/* Tabs */}
        {!readOnly && (
          <>
            <div className="grid grid-cols-5 gap-1 rounded-2xl bg-line-2 p-1">
              {TABS.map((t) => (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id)}
                  className={cn("flex h-14 flex-col items-center justify-center gap-0.5 rounded-xl text-[12.5px] font-bold transition", tab === t.id ? "bg-surface text-brand shadow-soft" : "text-muted")}
                >
                  <t.icon className="size-5" />
                  {t.label}
                </button>
              ))}
            </div>

            <div className="min-h-[200px]">
              {tab === "design" && (
                <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
                  {THEME_LIST.map((t) => (
                    <button
                      key={t.id}
                      onClick={() => set({ templateId: t.id }, true)}
                      className={cn("overflow-hidden rounded-xl text-left ring-1 transition active:scale-[0.97]", v.templateId === t.id ? "ring-[3px] ring-brand" : "ring-line")}
                    >
                      <InvitationCard data={data} template={t.id} side="front" ratio={148 / 210} />
                      <div className="flex items-center justify-between gap-1 bg-surface px-2 py-1.5 text-[12.5px] font-bold">
                        <span className="truncate">{t.name}</span>
                        {v.templateId === t.id && <Check className="size-3.5 shrink-0 text-brand" />}
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {tab === "font" && (
                <div className="grid grid-cols-2 gap-2.5">
                  <FontBtn active={v.fontId === "auto"} onClick={() => set({ fontId: "auto" }, true)} label="Shablonga mos" bg={theme.bg} ink={theme.ink}>
                    <span className="text-[13px] font-semibold opacity-70">avtomatik</span>
                  </FontBtn>
                  {FONTS.map((f) => (
                    <FontBtn key={f.id} active={v.fontId === f.id} onClick={() => set({ fontId: f.id }, true)} label={f.label} bg={theme.bg} ink={theme.ink}>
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
                        {card.groomName} & {card.brideName}
                      </span>
                    </FontBtn>
                  ))}
                </div>
              )}

              {tab === "media" && (
                <div className="flex flex-col gap-5">
                  <PhotoPicker value={v.photoUrl} onChange={(u) => set({ photoUrl: u }, true)} />
                  <MusicPicker value={v.musicTrack} onChange={(m) => set({ musicTrack: m }, true)} />
                </div>
              )}

{tab === "text" && (                <TextPanel headline={v.headline} message={v.message} hosts={v.hosts} groom={card.groomName} bride={card.brideName} onChange={(p) => set(p)} />              )}

              {tab === "gift" && (
                <div className="flex flex-col gap-4">
                  <Switch checked={v.showGifts} onChange={(x) => set({ showGifts: x }, true)} label="To‘yona bo‘limini ko‘rsatish" description="Pul to‘g‘ridan-to‘g‘ri kartangizga tushadi" />
                  {v.showGifts && (
                    <>
                      <Field label="Karta raqami (Uzcard / Humo)">
                        <Input
                          value={v.giftCardNumber ?? ""}
                          onChange={(e) => set({ giftCardNumber: e.target.value.replace(/[^\d]/g, "").slice(0, 16).replace(/(\d{4})(?=\d)/g, "$1 ") })}
                          inputMode="numeric"
                          placeholder="8600 1234 5678 9012"
                          className="h-12 text-[17px] tnum"
                        />
                      </Field>
                      <Field label="Karta egasi">
                        <Input value={v.giftCardHolder ?? ""} onChange={(e) => set({ giftCardHolder: e.target.value })} placeholder="AZIZ KARIMOV" className="h-12 text-[15px]" />
                      </Field>
                    </>
                  )}
                </div>
              )}
            </div>
          </>
        )}

        {/* Publish */}
        {!readOnly ? (
          v.isPublished ? (
            <div className="flex flex-col gap-1">
              <Button size="lg" className="h-14 text-[16px]" onClick={() => setShareOpen(true)}>
                <Share2 /> Mehmonlarga yuborish
              </Button>
              <button onClick={() => set({ isPublished: false }, true)} className="py-2 text-[13.5px] font-semibold text-muted">
                Vaqtincha yashirish
              </button>
            </div>
          ) : (
            <Button size="lg" className="h-14 text-[16px]" onClick={publish} disabled={pending}>
              {pending ? <Loader2 className="animate-spin" /> : <Send />} E’lon qilish va yuborish
            </Button>
          )
        ) : (
          <div className="rounded-xl bg-gold-50 px-4 py-3 text-[14px] text-ink-2 ring-1 ring-gold-100">Taklifnomani faqat to‘y egasi va tomon boshliqlari o‘zgartiradi.</div>
        )}

        {!readOnly && (
          <details className="group rounded-2xl border border-line bg-surface [&_summary::-webkit-details-marker]:hidden">
            <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3.5 text-[14.5px] font-semibold text-muted">
              Qo‘shimcha sozlamalar
              <ChevronDown className="size-5 transition group-open:rotate-180" />
            </summary>
            <div className="flex flex-col gap-5 border-t border-line p-4">
              <Switch checked={v.showRsvp} onChange={(x) => set({ showRsvp: x }, true)} label="“Kelasizmi?” formasi" description="Mehmonlar kelish-kelmasligini bildiradi" />
              <Field label="Click / Payme havolasi">
                <Input value={v.giftPayLink ?? ""} onChange={(e) => set({ giftPayLink: e.target.value })} placeholder="https://…" />
              </Field>
              <Field label="Havola" hint="Qisqa va esda qoladigan bo‘lsin">
                <div className="flex gap-2">
                  <div className="flex min-w-0 flex-1 items-center overflow-hidden rounded-xl border border-line bg-surface">
                    <span className="shrink-0 pl-3 text-[14px] text-faint">…/t/</span>
                    <input value={slugDraft} onChange={(e) => setSlugDraft(e.target.value)} className="h-11 min-w-0 flex-1 bg-transparent pr-3 text-[15px] font-semibold outline-none" />
                  </div>
                  <Button
                    variant="secondary"
                    disabled={slugDraft === slug}
                    onClick={() =>
                      start(async () => {
                        const r = await updateSlug(weddingId, slugDraft);
                        if (r.error) return void toast.error(r.error);
                        setSlug(r.slug!);
                        setSlugDraft(r.slug!);
                        toast.success("Havola yangilandi");
                      })
                    }
                  >
                    Saqlash
                  </Button>
                </div>
              </Field>
            </div>
          </details>
        )}
      </div>

      {/* Desktop phone preview */}
      <div className="hidden xl:block">
        <div className="sticky top-24">
          <div className="rounded-[46px] bg-[#1d1a16] p-[10px] shadow-[0_40px_80px_-30px_rgb(29_26_22/0.5)]">
            <div className="relative h-[740px] overflow-hidden rounded-[37px] bg-white">
              <div className="absolute left-1/2 top-2.5 z-20 h-[26px] w-[100px] -translate-x-1/2 rounded-full bg-[#1d1a16]" />
              <div className="h-full overflow-y-auto overscroll-contain [scrollbar-width:none]">
                <InvitationPage data={data} template={v.templateId} slug={slug} gifts={v} preview />
              </div>
            </div>
          </div>
        </div>
      </div>


      {/* Get file from the bot */}
      <Sheet open={tgOpen} onClose={() => !tgBusy && setTgOpen(false)} title="Telegram'ga yuborish">
        <div className="flex flex-col gap-3 pb-4">
          {hasTelegram ? (
            <>
              <p className="text-[14.5px] text-ink-2">Qaysi ko‘rinishda kerak? Bot faylni Telegram chatingizga yuboradi.</p>
              {(
                [
                  { id: "pdf", icon: "📄", title: "PDF", desc: "Chop etish uchun · old va orqa tomoni bitta faylda" },
                  { id: "png", icon: "🖼", title: "PNG rasm", desc: "Old va orqa tomoni · 2 ta rasm" },
                  { id: "story", icon: "📱", title: "Story rasmi", desc: "Instagram / Telegram story · 1080×1920" },
                ] as const
              ).map((o) => (
                <button
                  key={o.id}
                  onClick={() => sendToBot(o.id)}
                  disabled={!!tgBusy}
                  className="flex items-center gap-3.5 rounded-2xl border border-line bg-surface p-4 text-left transition active:scale-[0.99] disabled:opacity-60"
                >
                  <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-paper text-[24px]">{o.icon}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[16.5px] font-bold">{o.title}</span>
                    <span className="block text-[13.5px] text-muted">{o.desc}</span>
                  </span>
                  {tgBusy === o.id ? <Loader2 className="size-5 animate-spin text-brand" /> : <Send className="size-5 text-[#2aabee]" />}
                </button>
              ))}
              {tgBusy && <p className="text-center text-[13px] text-muted">Tayyorlanmoqda, bir necha soniya…</p>}
            </>
          ) : (
            <>
              <p className="text-[14.5px] text-ink-2">
                Hisobingiz hali Telegram bilan bog‘lanmagan. Botni oching va <b>telefon raqamingizni yuboring</b> — keyin shu tugma orqali PDF yoki rasmni bot yuboradi.
              </p>
              <a
                href={`https://t.me/${botUsername}?start=taklifnoma`}
                target="_blank"
                className="flex h-14 items-center justify-center gap-2 rounded-xl bg-[#2aabee] text-[16px] font-bold text-white"
              >
                <Send className="size-5" /> Botni ochish
              </a>
            </>
          )}
        </div>
      </Sheet>
      {/* Share sheet */}
      <Sheet open={shareOpen} onClose={() => setShareOpen(false)} title="Taklifnoma tayyor! 🎉">
        <div className="flex flex-col gap-3 pb-4">
          <p className="text-[14.5px] text-ink-2">Havolani mehmonlarga yuboring — ular sana, manzil va xaritani ko‘radi, kelishini bildiradi.</p>
          <div className="flex items-center gap-2 rounded-xl border border-line bg-paper p-1.5 pl-3">
            <span className="min-w-0 flex-1 truncate text-[14px] font-medium">{url}</span>
            <Button size="sm" onClick={copy}><Copy /> Nusxa</Button>
          </div>
          <a
            href={`https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(shareText)}`}
            target="_blank"
            className="flex h-14 items-center justify-center gap-2 rounded-xl bg-[#2aabee] text-[16px] font-bold text-white"
          >
            <Send className="size-5" /> Telegram’da yuborish
          </a>
          <Link
            href={`/kabinet/${weddingId}/chop-etish?format=story`}
            className="flex h-14 items-center justify-center gap-2 rounded-xl text-[16px] font-bold text-white"
            style={{ background: "linear-gradient(90deg,#f58529,#dd2a7b 50%,#8134af)" }}
          >
            <ImageDown className="size-5" /> Instagram story uchun rasm
          </Link>
          <button onClick={nativeShare} className="flex h-14 items-center justify-center gap-2 rounded-xl border border-line bg-surface text-[16px] font-bold">
            <Share2 className="size-5" /> Boshqa ilova orqali
          </button>
          <Link href={`/kabinet/${weddingId}/chop-etish`} className="py-2 text-center text-[14.5px] font-semibold text-brand">
            Qog‘ozda chop etish uchun PDF →
          </Link>
        </div>
      </Sheet>
    </div>
  );
}

function FontBtn({ active, onClick, label, bg, ink, children }: { active: boolean; onClick: () => void; label: string; bg: string; ink: string; children: React.ReactNode }) {
  return (
    <button onClick={onClick} className={cn("flex flex-col overflow-hidden rounded-xl text-left ring-1 transition active:scale-[0.97]", active ? "ring-[3px] ring-brand" : "ring-line")}>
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
