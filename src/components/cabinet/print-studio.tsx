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
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[340px_minmax(0,1fr)]">
      {/* Controls */}
      <div className="flex flex-col gap-5">
        <Card>
          <CardHeader title="Format" description="Bosmaxona uchun yoki ijtimoiy tarmoqlar uchun" />
          <div className="flex flex-col gap-4 p-5">
            <FormatGroup label="Chop etish" items={PRINT_FORMATS} value={fmt.id} onChange={setFmt} />
            <FormatGroup label="Telegram / Instagram" items={DIGITAL_FORMATS} value={fmt.id} onChange={setFmt} />
          </div>
        </Card>

        <Card>
          <CardHeader title="Shablon" />
          <div className="grid grid-cols-4 gap-2 p-5">
            {THEME_LIST.map((t) => (
              <button
                key={t.id}
                onClick={() => setTemplate(t.id)}
                title={t.name}
                className={cn("overflow-hidden rounded-lg ring-1 transition", template === t.id ? "ring-2 ring-brand ring-offset-2" : "ring-line hover:ring-faint")}
              >
                <InvitationCard data={data} template={t.id} side="front" ratio={148 / 210} />
              </button>
            ))}
          </div>
        </Card>

        {!digital && (
          <Card>
            <CardHeader title="Bosmaxona sozlamalari" />
            <div className="flex flex-col gap-4 p-5">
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
              <div className="flex gap-2.5 rounded-xl bg-gold-50 p-3 text-[12px] leading-relaxed text-ink-2 ring-1 ring-gold-100">
                <Info className="mt-0.5 size-4 shrink-0 text-gold" />
                <span>
                  PDF 300 DPI sifatda, 2 sahifali bo‘ladi: oldi va orqa tomoni. Bosmaxonaga shu faylni bering.
                </span>
              </div>
            </div>
          </Card>
        )}

        <div className="flex flex-col gap-2">
          {!digital && (
            <Button size="lg" onClick={() => download(opts("pdf"), "pdf")} disabled={!!busy} className="h-14 text-[16px]">
              {spin("pdf", <FileText />)} PDF yuklab olish
            </Button>
          )}
          {digital && (
            <Button size="lg" onClick={() => download(opts("png"), "png-front")} disabled={!!busy} className="h-14 text-[16px]" style={{ background: "linear-gradient(90deg,#f58529,#dd2a7b 50%,#8134af)" }}>
              {spin("png-front", <Download />)} {fmt.id === "story" ? "Story" : "Post"} rasmini yuklab olish
            </Button>
          )}
          {hasTelegram && (
            <Button variant="secondary" size="lg" onClick={() => sendTelegram(opts(digital ? "png" : "pdf"), "tg")} disabled={!!busy}>
              {spin("tg", <Send />)} Telegram&apos;ga yuborish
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
          {busy && <p className="text-center text-[12.5px] text-muted">Fayl tayyorlanmoqda, bir necha soniya…</p>}
          {!digital && (
            <Link href="/xizmatlar?tur=matbaa" className="mt-2 flex items-center gap-3 rounded-2xl border border-gold-100 bg-gold-50 p-4 active:scale-[0.99]">
              <Printer className="size-5 shrink-0 text-gold" />
              <span className="min-w-0 flex-1 text-[14px] font-bold">Tayyor PDF faylni qog‘ozga chiqartirish</span>
              <span className="text-[13px] font-bold text-brand">Bosmaxonalar →</span>
            </Link>
          )}
        </div>
      </div>

      {/* Preview */}
      <Card className="bg-grain order-first overflow-hidden bg-[#efe9df] lg:order-none">
        <div className="flex items-center justify-between border-b border-line bg-surface/70 px-5 py-3 text-[12.5px] backdrop-blur">
          <span className="font-semibold">
            {fmt.name} · {fmt.desc}
          </span>
          {!digital && bleed > 0 && (
            <span className="flex items-center gap-1.5 text-muted">
              <span className="inline-block h-0 w-5 border-t border-dashed border-rose" /> kesish chizig‘i
            </span>
          )}
        </div>
        <div className="grid gap-6 p-6 sm:grid-cols-2 sm:p-10">
          {(["front", "back"] as const).map((side) => (
            <div key={side} className="flex flex-col items-center gap-3">
              <div
                className="relative w-full shadow-[0_24px_48px_-20px_rgb(29_26_22/0.45)]"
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
              <span className="text-[12px] font-semibold uppercase tracking-wider text-muted">{side === "front" ? "Old tomoni" : "Orqa tomoni"}</span>
            </div>
          ))}
        </div>
        {nUp && !digital && (
          <div className="flex items-center gap-2 border-t border-line bg-surface/70 px-5 py-3 text-[12.5px] text-muted">
            <Printer className="size-4" /> A4 varaqda nechta sig‘sa shuncha joylanadi, orqa tomoni ikki tomonlama chop etish uchun ko‘zgu tartibida.
          </div>
        )}
      </Card>
    </div>
  );
}

function FormatGroup({ label, items, value, onChange }: { label: string; items: Fmt[]; value: string; onChange: (f: Fmt) => void }) {
  return (
    <div>
      <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-faint">{label}</div>
      <div className="grid grid-cols-2 gap-2">
        {items.map((f) => (
          <button
            key={f.id}
            onClick={() => onChange(f)}
            className={cn(
              "flex items-center gap-3 rounded-xl border p-2.5 text-left transition",
              value === f.id ? "border-brand bg-brand-50 ring-1 ring-brand" : "border-line hover:border-faint/60",
            )}
          >
            <span className="grid h-9 w-9 shrink-0 place-items-center">
              <span
                className={cn("block rounded-[2px] border-[1.5px]", value === f.id ? "border-brand bg-surface" : "border-faint bg-surface")}
                style={{ width: (f.w / Math.max(f.w, f.h)) * 26, height: (f.h / Math.max(f.w, f.h)) * 32 }}
              />
            </span>
            <span className="min-w-0">
              <span className="block text-[13.5px] font-bold">{f.name}</span>
              <span className="block truncate text-[11px] text-muted">{f.desc}</span>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
