"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, Check, ChevronDown, Copy, Eye, FileText, Gift, Image as ImageIcon, ImageDown, ImagePlus, Loader2, Palette, PenLine, Send, Share2, Smartphone, Type } from "lucide-react";
import { toast } from "sonner";
import { saveInvitation, updateSlug, type InvitationInput } from "@/app/actions/wedding";
import type { CardData } from "@/components/invitation/types";
import { InvitationCard } from "@/components/invitation/card";
import { InvitationPage } from "@/components/invitation/invitation-page";
import { THEME_LIST, getTheme } from "@/components/invitation/templates";
import { FontGrid, MusicPicker, PhotoPicker, TextPanel } from "@/components/invitation/pickers";
import { Button, ButtonLink } from "@/components/ui/button";
import { Badge, Card } from "@/components/ui/card";
import { Field, Input, Switch } from "@/components/ui/field";
import { Sheet } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

/** Telegram’s own blue — only on buttons that open Telegram. */
const TG_BUTTON =
  "flex h-12 items-center justify-center gap-2 rounded-full bg-[#229ed9] px-6 text-[15px] font-semibold text-white transition-colors hover:bg-[#1c8dc4] active:scale-[0.98]";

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
      toast.success("Yuborildi! Telegram'da botni oching");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Yuborib bo‘lmadi");
    } finally {
      setTgBusy(null);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_360px] lg:grid-rows-[auto_auto_1fr] lg:gap-x-8 xl:grid-cols-[minmax(0,1fr)_400px]">
      {/* 1 · Status, notices and (below desktop) the card itself */}
      <div className="flex min-w-0 flex-col gap-4 lg:col-start-1">
        <div className="flex min-h-7 items-center justify-between gap-3">
          <Badge tone={v.isPublished ? "ok" : "neutral"} className="gap-1.5 px-2.5 py-1 text-[13px]">
            <span className={cn("size-1.5 rounded-full", v.isPublished ? "bg-ok" : "bg-faint")} />
            {v.isPublished ? "E’lon qilingan" : "Qoralama"}
          </Badge>
          <span role="status" className="text-[13px] text-muted">
            {status === "saving" ? (
              <span className="inline-flex items-center gap-1.5"><Loader2 className="size-3.5 animate-spin" /> Saqlanmoqda…</span>
            ) : status === "saved" ? (
              <span className="inline-flex items-center gap-1.5 text-ok"><Check className="size-3.5" /> Saqlandi</span>
            ) : null}
          </span>
        </div>

        {readOnly && (
          <div role="note" className="rounded-xl bg-line-2 px-4 py-3 text-sm leading-snug text-ink-2">
            Taklifnomani faqat to‘y egasi va tomon boshliqlari o‘zgartiradi.
          </div>
        )}

        {(missingDate || missingPlace) && (
          <Link
            href={missingDate ? `/kabinet/${weddingId}#sozlamalar` : `/kabinet/${weddingId}/tadbirlar`}
            className="flex min-h-12 items-center gap-3 rounded-xl bg-warn-50 px-3.5 py-2.5 text-sm"
          >
            <AlertCircle className="size-5 shrink-0 text-warn" />
            <span className="min-w-0 flex-1 font-medium text-ink">{missingDate ? "To‘y sanasi kiritilmagan" : "To‘y manzili kiritilmagan"}</span>
            <span className="shrink-0 font-semibold text-brand">Kiritish →</span>
          </Link>
        )}

        {/* Card preview. Desktop shows the live page in the right column instead. */}
        <div className="rounded-2xl bg-line-2 px-4 pb-2 pt-5 lg:hidden">
          <div className="mx-auto w-full max-w-60 overflow-hidden rounded-xl shadow-lift ring-1 ring-ink/5">
            <InvitationCard data={data} template={v.templateId} side="front" ratio={148 / 210} />
          </div>
          <a href={`/t/${slug}`} target="_blank" className="mx-auto mt-2 flex h-10 w-fit items-center gap-1.5 px-3 text-sm font-semibold text-brand hover:underline">
            <Eye className="size-4" /> To‘liq ko‘rish
          </a>
        </div>
      </div>

      {/* 2 · Actions and the live preview: right after the card on phones, a sticky column on desktop */}
      <div className="min-w-0 lg:col-start-2 lg:row-span-3 lg:row-start-1">
        <div className="flex flex-col gap-4 lg:sticky lg:top-24">
          <div className="mx-auto flex w-full max-w-md flex-col gap-2 lg:max-w-none">
            {!readOnly &&
              (v.isPublished ? (
                <Button size="xl" onClick={() => setShareOpen(true)}>
                  <Share2 /> Mehmonlarga yuborish
                </Button>
              ) : (
                <Button size="xl" onClick={publish} disabled={pending}>
                  {pending ? <Loader2 className="animate-spin" /> : <Send />} E’lon qilish va yuborish
                </Button>
              ))}
            {/* two lines, so the label fits a 360px phone without shrinking */}
            <Button variant="secondary" size="xl" className="gap-3" onClick={() => setTgOpen(true)}>
              <Send className="text-[#229ed9]" />
              <span className="flex flex-col items-start leading-tight">
                <span className="text-[15px]">Telegram&apos;ga yuborish</span>
                <span className="text-xs font-normal text-muted">PDF yoki PNG</span>
              </span>
            </Button>
            {!readOnly && v.isPublished && (
              <Button variant="ghost" size="sm" className="h-10 self-center text-muted" onClick={() => set({ isPublished: false }, true)}>
                Vaqtincha yashirish
              </Button>
            )}
          </div>

          {/* The online invitation as guests see it; scrolls inside its own frame */}
          <div className="hidden rounded-2xl bg-line-2 px-4 pb-2 pt-4 lg:block">
            <div className="no-scrollbar h-[calc(100dvh-24rem)] max-h-180 min-h-80 overflow-y-auto overflow-x-hidden overscroll-contain rounded-xl bg-surface shadow-lift ring-1 ring-ink/5">
              <InvitationPage data={data} template={v.templateId} slug={slug} gifts={v} preview />
            </div>
            <a href={`/t/${slug}`} target="_blank" className="mx-auto mt-2 flex h-10 w-fit items-center gap-1.5 px-3 text-sm font-semibold text-brand hover:underline">
              <Eye className="size-4" /> To‘liq ko‘rish
            </a>
          </div>
        </div>
      </div>

      {/* 3 · Editor: five tabs, every change is saved by itself */}
      {!readOnly && (
        <Card className="min-w-0 lg:col-start-1">
          <div role="tablist" className="grid grid-cols-5 gap-1 border-b border-line-2 p-1.5">
            {TABS.map((t) => {
              const on = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={on}
                  onClick={() => setTab(t.id)}
                  className={cn(
                    "flex h-14 flex-col items-center justify-center gap-1 rounded-xl text-xs font-medium transition-colors sm:h-10 sm:flex-row sm:gap-2 sm:rounded-full sm:text-sm",
                    on ? "bg-ink text-white" : "text-muted hover:bg-line-2 hover:text-ink",
                  )}
                >
                  <t.icon className="size-5 sm:size-4" />
                  {t.label}
                </button>
              );
            })}
          </div>

          <div role="tabpanel" className="min-h-52 p-4 sm:p-5">
            {tab === "design" && (
              <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
                {THEME_LIST.map((t) => {
                  const on = v.templateId === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => set({ templateId: t.id }, true)}
                      aria-pressed={on}
                      className={cn("overflow-hidden rounded-xl bg-surface text-left transition active:scale-[0.98]", on ? "ring-2 ring-brand" : "ring-1 ring-line hover:ring-faint")}
                    >
                      <InvitationCard data={data} template={t.id} side="front" ratio={148 / 210} />
                      <div className="flex h-9 items-center justify-between gap-1 px-2.5 text-[13px] font-medium">
                        <span className="truncate">{t.name}</span>
                        {on && (
                          <span className="grid size-4 shrink-0 place-items-center rounded-full bg-brand text-white">
                            <Check className="size-3" strokeWidth={3} />
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {tab === "font" && <FontGrid theme={theme} names={`${card.groomName} & ${card.brideName}`} value={v.fontId} onChange={(id) => set({ fontId: id }, true)} />}

            {tab === "media" && (
              <div className="flex flex-col gap-5">
                <PhotoPicker value={v.photoUrl} onChange={(u) => set({ photoUrl: u }, true)} />
                <div className="h-px bg-line-2" />
                <MusicPicker value={v.musicTrack} onChange={(m) => set({ musicTrack: m }, true)} />
              </div>
            )}

            {tab === "text" && <TextPanel headline={v.headline} message={v.message} hosts={v.hosts} groom={card.groomName} bride={card.brideName} onChange={(p) => set(p)} />}

            {tab === "gift" && (
              <div className="flex flex-col gap-5">
                <Switch checked={v.showGifts} onChange={(x) => set({ showGifts: x }, true)} label="To‘yona bo‘limini ko‘rsatish" description="Pul to‘g‘ridan-to‘g‘ri kartangizga tushadi" />
                {v.showGifts && (
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Karta raqami (Uzcard / Humo)">
                      <Input
                        value={v.giftCardNumber ?? ""}
                        onChange={(e) => set({ giftCardNumber: e.target.value.replace(/[^\d]/g, "").slice(0, 16).replace(/(\d{4})(?=\d)/g, "$1 ") })}
                        inputMode="numeric"
                        placeholder="8600 1234 5678 9012"
                        className="tnum"
                      />
                    </Field>
                    <Field label="Karta egasi">
                      <Input value={v.giftCardHolder ?? ""} onChange={(e) => set({ giftCardHolder: e.target.value })} placeholder="AZIZ KARIMOV" />
                    </Field>
                  </div>
                )}
              </div>
            )}
          </div>
        </Card>
      )}

      {/* 4 · Rarely needed settings */}
      {!readOnly && (
        <details className="group min-w-0 rounded-2xl border border-line bg-surface lg:col-start-1 lg:self-start [&_summary::-webkit-details-marker]:hidden">
          <summary className="flex min-h-12 list-none items-center justify-between gap-3 px-4 text-[15px] font-semibold sm:px-5">
            Qo‘shimcha sozlamalar
            <ChevronDown className="size-5 shrink-0 text-muted transition-transform group-open:rotate-180" />
          </summary>
          <div className="flex flex-col gap-5 border-t border-line-2 p-4 sm:p-5">
            <Switch checked={v.showRsvp} onChange={(x) => set({ showRsvp: x }, true)} label="“Kelasizmi?” formasi" description="Mehmonlar kelish-kelmasligini bildiradi" />
            <Field label="Click / Payme havolasi">
              <Input value={v.giftPayLink ?? ""} onChange={(e) => set({ giftPayLink: e.target.value })} placeholder="https://…" />
            </Field>
            <Field label="Havola" hint="Qisqa va esda qoladigan bo‘lsin">
              <div className="flex gap-2">
                {/* same look as inputClass, with the fixed “…/t/” prefix inside the field */}
                <div className="flex h-11 min-w-0 flex-1 items-center rounded-xl border border-line bg-surface transition hover:border-faint focus-within:border-brand focus-within:shadow-ring hover:focus-within:border-brand">
                  <span className="shrink-0 pl-3.5 text-base text-muted sm:text-[15px]">…/t/</span>
                  <input value={slugDraft} onChange={(e) => setSlugDraft(e.target.value)} className="h-full min-w-0 flex-1 rounded-r-xl bg-transparent pr-3.5 text-base font-medium text-ink outline-none sm:text-[15px]" />
                </div>
                <Button
                  variant="secondary"
                  className="shrink-0"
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

      {/* Get file from the bot */}
      <Sheet open={tgOpen} onClose={() => !tgBusy && setTgOpen(false)} title="Telegram'ga yuborish">
        <div className="flex flex-col gap-3 pb-2">
          {hasTelegram ? (
            <>
              <p className="text-sm leading-relaxed text-muted">Qaysi ko‘rinishda kerak? Bot faylni Telegram chatingizga yuboradi.</p>
              <div className="divide-y divide-line-2 overflow-hidden rounded-2xl border border-line">
                {(
                  [
                    { id: "pdf", icon: FileText, title: "PDF", desc: "Chop etish uchun · old va orqa tomoni bitta faylda" },
                    { id: "png", icon: ImageIcon, title: "PNG rasm", desc: "Old va orqa tomoni · 2 ta rasm" },
                    { id: "story", icon: Smartphone, title: "Story rasmi", desc: "Instagram / Telegram story · 1080×1920" },
                  ] as const
                ).map((o) => (
                  <button
                    key={o.id}
                    type="button"
                    onClick={() => sendToBot(o.id)}
                    disabled={!!tgBusy}
                    className="flex w-full items-center gap-3.5 px-4 py-3.5 text-left transition-colors hover:bg-paper disabled:opacity-60"
                  >
                    <o.icon className="size-5 shrink-0 text-muted" />
                    <span className="min-w-0 flex-1">
                      <span className="block text-[15px] font-semibold">{o.title}</span>
                      <span className="block text-[13px] leading-snug text-muted">{o.desc}</span>
                    </span>
                    {tgBusy === o.id ? <Loader2 className="size-5 shrink-0 animate-spin text-muted" /> : <Send className="size-5 shrink-0 text-[#229ed9]" />}
                  </button>
                ))}
              </div>
              {tgBusy && (
                <p role="status" className="text-center text-[13px] text-muted">
                  Tayyorlanmoqda, bir necha soniya…
                </p>
              )}
            </>
          ) : (
            <>
              <p className="text-sm leading-relaxed text-muted">
                Hisobingiz hali Telegram bilan bog‘lanmagan. Botni oching va <b className="font-semibold text-ink">telefon raqamingizni yuboring</b> — keyin shu tugma orqali PDF yoki rasmni bot yuboradi.
              </p>
              <a href={`https://t.me/${botUsername}?start=taklifnoma`} target="_blank" className={TG_BUTTON}>
                <Send className="size-5" /> Botni ochish
              </a>
            </>
          )}
        </div>
      </Sheet>

      {/* Share sheet */}
      <Sheet open={shareOpen} onClose={() => setShareOpen(false)} title="Taklifnoma tayyor!">
        <div className="flex flex-col gap-2.5 pb-2">
          <p className="text-sm leading-relaxed text-muted">Havolani mehmonlarga yuboring — ular sana, manzil va xaritani ko‘radi, kelishini bildiradi.</p>
          <div className="mb-1 flex items-center gap-2 rounded-xl border border-line bg-paper py-1.5 pl-3.5 pr-1.5">
            <span className="min-w-0 flex-1 truncate text-sm font-medium">{url}</span>
            <Button variant="secondary" size="sm" className="h-10 shrink-0" onClick={copy}>
              <Copy /> Nusxa
            </Button>
          </div>
          <a href={`https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(shareText)}`} target="_blank" className={TG_BUTTON}>
            <Send className="size-5" /> Telegram’da yuborish
          </a>
          <ButtonLink href={`/kabinet/${weddingId}/chop-etish?format=story`} variant="secondary" size="lg">
            <ImageDown /> Instagram story uchun rasm
          </ButtonLink>
          <Button variant="secondary" size="lg" onClick={nativeShare}>
            <Share2 /> Boshqa ilova orqali
          </Button>
          <Link href={`/kabinet/${weddingId}/chop-etish`} className="mx-auto flex h-10 items-center px-3 text-sm font-semibold text-brand hover:underline">
            Qog‘ozda chop etish uchun PDF →
          </Link>
        </div>
      </Sheet>
    </div>
  );
}
