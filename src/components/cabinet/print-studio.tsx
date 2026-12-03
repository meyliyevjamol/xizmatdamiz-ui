"use client";

import { useState } from "react";
import Link from "next/link";
import { inMiniApp } from "@/lib/tg-client";
import { Download, FileImage, FileText, Info, Loader2, Printer, Send } from "lucide-react";
import { toast } from "sonner";
import type { CardData } from "@/components/invitation/types";
import { InvitationCard } from "@/components/invitation/card";
import { THEME_LIST } from "@/components/invitation/templates";
import { Card, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/field";
import { cn } from "@/lib/utils";
import { ALL_FORMATS, DIGITAL_FORMATS, exportQuery, geometry, PRINT_FORMATS, type ExportOpts, type Fmt } from "@/lib/print-formats";

type Props = { weddingId: string; data: CardData; template: string; initialFormat?: string; hasTelegram: boolean };

/** Files are rendered on the server (headless Chromium) — works the same on every phone, incl. the Telegram in-app browser. */
export function PrintStudio({ weddingId, data, template: initialTemplate, initialFormat, hasTelegram }: Props) {
  const [fmt, setFmt] = useState<Fmt>(ALL_FORMATS.find((f) => f.id === initialFormat) ?? PRINT_FORMATS[0]);
  const [template, setTemplate] = useState(initialTemplate);
  const [bleedOn, setBleedOn] = useState(true);
  const [marks, setMarks] = useState(true);
  const [nUp, setNUp] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);

  const digital = !!fmt.digital;
  const { bleed, fullW, ratio, bleedFrac } = geometry(fmt, { bleed: bleedOn, nup: nUp });

  const opts = (kind: ExportOpts["kind"], side: ExportOpts["side"] = "front"): ExportOpts => ({ kind, fmt: fmt.id, template, side, bleed: bleedOn, marks, nup: nUp });
  const url = (o: ExportOpts) => `/api/export/${weddingId}?${exportQuery(o)}`;

  async function download(o: ExportOpts, key: string) {
    // In-app browsers (Telegram, Instagram) can't save blobs — let them open the file URL directly.
    // Mini App: files can’t be saved from the webview — the bot sends them to the chat instead.
    if (inMiniApp()) return sendTelegram(o, key);
    if (/Telegram|Instagram|FBAN|FBAV/i.test(navigator.userAgent) || "TelegramWebviewProxy" in window) {
      window.location.href = url(o);
      return;
    }
    setBusy(key);
    try {
      const r = await fetch(url(o));
      if (!r.ok) throw new Error(((await r.json().catch(() => null)) as { error?: string } | null)?.error ?? "Xatolik");
      const name = /filename="([^"]+)"/.exec(r.headers.get("content-disposition") ?? "")?.[1] ?? `taklifnoma.${o.kind}`;
      const href = URL.createObjectURL(await r.blob());
      const a = document.createElement("a");
      a.href = href;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(href), 60_000);
      toast.success(o.kind === "pdf" ? "PDF yuklab olindi" : "Rasm yuklab olindi");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Faylni tayyorlashda xatolik");
    } finally {
      setBusy(null);
    }
  }

  async function sendTelegram(o: ExportOpts, key: string) {
    setBusy(key);
    try {
      const r = await fetch(url(o), { method: "POST" });
      const j = (await r.json().catch(() => ({}))) as { error?: string };
      if (!r.ok) throw new Error(j.error ?? "Xatolik");
      toast.success("Telegram'ga yuborildi — botni oching");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Yuborib bo‘lmadi");
    } finally {
      setBusy(null);
    }
  }

  const spin = (key: string, icon: React.ReactNode) => (busy === key ? <Loader2 className="animate-spin" /> : icon);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[360px_minmax(0,1fr)] lg:items-start">
      {/* Controls: one column on phones and desktop, two on tablets where the page is still a single column */}
      <div className="grid min-w-0 gap-4 sm:grid-cols-2 lg:grid-cols-1">
        <Card>
          <CardHeader title="Format" description="Bosmaxona uchun yoki ijtimoiy tarmoqlar uchun" className="px-4 pt-4 sm:px-5 sm:pt-5" />
          <div className="flex flex-col gap-4 p-4 sm:p-5">
            <FormatGroup label="Chop etish" items={PRINT_FORMATS} value={fmt.id} onChange={setFmt} />
            <FormatGroup label="Telegram / Instagram" items={DIGITAL_FORMATS} value={fmt.id} onChange={setFmt} />
          </div>
        </Card>

        <Card>
          <CardHeader title="Shablon" className="px-4 pt-4 sm:px-5 sm:pt-5" />
          <div className="grid grid-cols-4 gap-2.5 p-4 sm:p-5">
            {THEME_LIST.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTemplate(t.id)}
                title={t.name}
                aria-label={t.name}
                aria-pressed={template === t.id}
                className={cn("overflow-hidden rounded-lg transition active:scale-[0.98]", template === t.id ? "ring-2 ring-brand" : "ring-1 ring-line hover:ring-faint")}
              >
                <InvitationCard data={data} template={t.id} side="front" ratio={148 / 210} />
              </button>
            ))}
          </div>
        </Card>

        {!digital && (
          <Card>
            <CardHeader title="Bosmaxona sozlamalari" className="px-4 pt-4 sm:px-5 sm:pt-5" />
            <div className="flex flex-col gap-4 p-4 sm:p-5">
              <Switch
                checked={nUp}
                onChange={setNUp}
                label="A4 varaqqa joylash"
                description="Uy yoki ofis printerida chop etib, qaychi bilan kesish uchun"
              />
              {!nUp && (
                <>
                  <Switch checked={bleedOn} onChange={setBleedOn} label="Bleed: 3 mm" description="Kesishda oq chiziq qolmasligi uchun fon chetga cho‘ziladi" />
                  <Switch checked={marks} onChange={setMarks} label="Kesish belgilari" description="Burchaklarda kesish chiziqlari (crop marks)" />
                </>
              )}
              <div className="flex gap-2.5 rounded-xl bg-line-2 p-3 text-[13px] leading-relaxed text-ink-2">
                <Info className="mt-0.5 size-4 shrink-0 text-muted" />
                <span>
                  PDF 300 DPI sifatda, 2 sahifali bo‘ladi: oldi va orqa tomoni. Bosmaxonaga shu faylni bering.
                </span>
              </div>
            </div>
          </Card>
        )}

        <div className="flex flex-col gap-2">
          {!digital && (
            <Button size="lg" onClick={() => download(opts("pdf"), "pdf")} disabled={!!busy}>
              {spin("pdf", <FileText />)} PDF yuklab olish
            </Button>
          )}
          {digital && (
            <Button size="lg" onClick={() => download(opts("png"), "png-front")} disabled={!!busy}>
              {spin("png-front", <Download />)} {fmt.id === "story" ? "Story" : "Post"} rasmini yuklab olish
            </Button>
          )}
          {hasTelegram && (
            <Button variant="secondary" size="lg" onClick={() => sendTelegram(opts(digital ? "png" : "pdf"), "tg")} disabled={!!busy}>
              {spin("tg", <Send className="text-[#229ed9]" />)} Telegram&apos;ga yuborish
            </Button>
          )}
          {!digital && (
            <div className="grid grid-cols-2 gap-2">
              <Button variant="secondary" onClick={() => download(opts("png", "front"), "png-front")} disabled={!!busy}>
                {spin("png-front", <FileImage />)} Old tomoni
              </Button>
              <Button variant="secondary" onClick={() => download(opts("png", "back"), "png-back")} disabled={!!busy}>
                {spin("png-back", <FileImage />)} Orqa tomoni
              </Button>
            </div>
          )}
          {busy && (
            <p role="status" className="py-1 text-center text-[13px] text-muted">
              Fayl tayyorlanmoqda, bir necha soniya…
            </p>
          )}
          {!digital && (
            <Link href="/xizmatlar?tur=matbaa" className="mt-2 flex items-center gap-3 rounded-2xl border border-line bg-surface p-4 transition-colors hover:border-faint">
              <Printer className="size-5 shrink-0 text-muted" />
              <span className="min-w-0 flex-1 text-sm font-medium leading-snug">Tayyor PDF faylni qog‘ozga chiqartirish</span>
              <span className="shrink-0 text-[13px] font-semibold text-brand">Bosmaxonalar →</span>
            </Link>
          )}
        </div>
      </div>

      {/* Preview: a neutral well, the cards float in it. First on phones, sticky beside the controls on desktop. */}
      <div className="order-first rounded-2xl bg-line-2 lg:sticky lg:top-24 lg:order-none">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 pt-4 text-[13px] sm:px-6 sm:pt-5">
          <span className="font-medium text-ink-2">
            {fmt.name} · {fmt.desc}
          </span>
          {!digital && bleed > 0 && (
            <span className="flex items-center gap-1.5 text-muted">
              <span className="inline-block h-0 w-5 border-t border-dashed border-rose" /> kesish chizig‘i
            </span>
          )}
        </div>
        <div className="grid grid-cols-2 gap-3 p-4 sm:gap-6 sm:p-6 lg:p-8">
          {(["front", "back"] as const).map((side) => (
            <div key={side} className="flex flex-col items-center gap-2.5">
              <div
                className="relative w-full overflow-hidden rounded-xl shadow-lift ring-1 ring-ink/5"
                style={{ maxWidth: digital ? 260 : Math.min(360, 360 * (fullW / 160)) }}
              >
                <InvitationCard data={data} template={template} side={side} ratio={ratio} bleed={bleedFrac} />
                {bleed > 0 && (
                  <div
                    className="pointer-events-none absolute border border-dashed border-rose/80"
                    style={{ left: `${bleedFrac.x * 100}%`, right: `${bleedFrac.x * 100}%`, top: `${bleedFrac.y * 100}%`, bottom: `${bleedFrac.y * 100}%` }}
                  />
                )}
              </div>
              <span className="text-[13px] font-medium text-muted">{side === "front" ? "Old tomoni" : "Orqa tomoni"}</span>
            </div>
          ))}
        </div>
        {nUp && !digital && (
          <div className="flex items-start gap-2 border-t border-line px-4 py-3 text-[13px] leading-relaxed text-muted sm:px-6">
            <Printer className="mt-0.5 size-4 shrink-0" /> A4 varaqda nechta sig‘sa shuncha joylanadi, orqa tomoni ikki tomonlama chop etish uchun ko‘zgu tartibida.
          </div>
        )}
      </div>
    </div>
  );
}

function FormatGroup({ label, items, value, onChange }: { label: string; items: Fmt[]; value: string; onChange: (f: Fmt) => void }) {
  return (
    <div>
      <div className="mb-2 text-[13px] font-medium text-muted">{label}</div>
      <div className="grid grid-cols-2 gap-2">
        {items.map((f) => {
          const on = value === f.id;
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => onChange(f)}
              aria-pressed={on}
              title={f.desc}
              className={cn("flex min-h-14 items-center gap-2.5 rounded-xl bg-surface px-2.5 py-2 text-left transition", on ? "ring-2 ring-brand" : "ring-1 ring-line hover:ring-faint")}
            >
              {/* the sheet drawn to scale — tells the formats apart at a glance */}
              <span className="grid size-8 shrink-0 place-items-center">
                <span
                  className={cn("block rounded-xs border", on ? "border-brand bg-brand-50" : "border-faint bg-surface")}
                  style={{ width: (f.w / Math.max(f.w, f.h)) * 26, height: (f.h / Math.max(f.w, f.h)) * 32 }}
                />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold">{f.name}</span>
                <span className="block truncate text-xs text-muted tnum">{f.desc}</span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
