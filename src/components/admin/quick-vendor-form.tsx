"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, ImagePlus, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import { vendorPhotoProblem } from "@/lib/image-check";
import { saveVendor } from "@/app/actions/vendors";
import { VENDOR_CATEGORIES } from "@/lib/wedding-data";
import { cn, formatNumber, parseNumber } from "@/lib/utils";
import { RegionDistrict } from "@/components/ui/region-select";
import { Field, Input, Textarea } from "@/components/ui/field";
import { Button } from "@/components/ui/button";
import { CategoryIcon } from "@/components/services/category-icon";

/** Simple “add a vendor” form: only what the catalog really needs. Details can be edited later. */
export function QuickVendorForm() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [busy, setBusy] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const [v, setV] = useState({
    category: "",
    name: "",
    region: "Toshkent shahri",
    district: "",
    priceFrom: 0,
    phone: "",
    link: "",
    description: "",
    images: [] as string[],
  });
  const set = (p: Partial<typeof v>) => setV((s) => ({ ...s, ...p }));

  async function upload(files: FileList) {
    setBusy(true);
    try {
      for (const f of [...files].slice(0, 6 - v.images.length)) {
        const bad = await vendorPhotoProblem(f);
        if (bad) {
          toast.error(bad, { duration: 8000 });
          continue;
        }
        const fd = new FormData();
        fd.append("file", f);
        const r = await fetch("/api/upload", { method: "POST", body: fd });
        const j = (await r.json()) as { url?: string; error?: string };
        if (!j.url) throw new Error(j.error ?? "Yuklab bo‘lmadi");
        setV((s) => ({ ...s, images: [...s.images, j.url!] }));
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Xatolik");
    } finally {
      setBusy(false);
    }
  }

  const submit = () =>
    start(async () => {
      if (!v.category) return void toast.error("Yo‘nalishni tanlang");
      if (v.name.trim().length < 2) return void toast.error("Nomini yozing");
      const ig = v.link.match(/instagram\.com\/([\w.]+)/i)?.[1] ?? (v.link.startsWith("@") ? v.link.slice(1) : null);
      const tgm = v.link.match(/t\.me\/(\w+)/i)?.[1] ?? null;
      const r = await saveVendor(null, {
        name: v.name.trim(),
        category: v.category,
        region: v.region,
        district: v.district || null,
        phone: v.phone || null,
        instagram: ig,
        telegram: tgm,
        description: v.description,
        priceFrom: v.priceFrom,
        priceUnit: "FIXED",
        rating: 0,
        coverImage: v.images[0] ?? null,
        images: v.images,
        tags: [],
        isActive: true,
        isVerified: false,
        packages: [],
        busyDates: [],
      });
      if (r.error) return void toast.error(r.error);
      toast.success("Xizmat katalogga qo‘shildi");
      router.push("/admin/xizmatlar?tab=hammasi");
      router.refresh();
    });

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6">
      <section>
        <div className="mb-2.5 text-[15px] font-bold">1. Yo‘nalish</div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {VENDOR_CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => set({ category: c.id })}
              className={cn("flex h-14 items-center gap-2.5 rounded-2xl border-2 px-3 text-left text-[14px] font-bold transition", v.category === c.id ? "border-brand bg-brand-50 text-brand" : "border-line bg-surface")}
            >
              <CategoryIcon category={c.id} className="size-5 shrink-0" />
              <span className="leading-tight">{c.label}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <div className="text-[15px] font-bold">2. Asosiy ma’lumot</div>
        <Field label="Nomi">
          <Input value={v.name} onChange={(e) => set({ name: e.target.value })} placeholder="Masalan: “Navro‘z” to‘yxonasi" className="h-12 text-[16px]" />
        </Field>
        <RegionDistrict region={v.region} district={v.district} onChange={(x) => set(x)} />
        <div className="grid grid-cols-2 gap-3">
          <Field label="Narxi (so‘mdan)">
            <Input inputMode="numeric" value={v.priceFrom ? formatNumber(v.priceFrom) : ""} onChange={(e) => set({ priceFrom: parseNumber(e.target.value) })} placeholder="5 000 000" className="h-12 text-[16px] tnum" />
          </Field>
          <Field label="Telefon">
            <Input inputMode="tel" value={v.phone} onChange={(e) => set({ phone: e.target.value })} placeholder="+998 90 123 45 67" className="h-12 text-[16px]" />
          </Field>
        </div>
        <Field label="Instagram yoki Telegram" hint="@nom yoki havola">
          <Input value={v.link} onChange={(e) => set({ link: e.target.value.trim() })} placeholder="@navruz_toyxona" className="h-12 text-[16px]" />
        </Field>
        <Field label="Qisqa tavsif (ixtiyoriy)">
          <Textarea rows={3} value={v.description} onChange={(e) => set({ description: e.target.value })} placeholder="Zal 500 kishilik, avtoturargoh bor…" />
        </Field>
      </section>

      <section>
        <div className="mb-2.5 text-[15px] font-bold">3. Rasmlar</div>
        <div className="flex flex-wrap gap-2.5">
          {v.images.map((src, i) => (
            <div key={src} className="relative size-24 overflow-hidden rounded-2xl ring-1 ring-line">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt="" className="size-full object-cover" />
              {i === 0 && <span className="absolute left-1.5 top-1.5 rounded-full bg-ink/70 px-1.5 text-[10px] font-bold text-white">Asosiy</span>}
              <button type="button" onClick={() => set({ images: v.images.filter((x) => x !== src) })} className="absolute right-1.5 top-1.5 grid size-6 place-items-center rounded-full bg-white/90 text-ink" aria-label="O‘chirish">
                <X className="size-3.5" />
              </button>
            </div>
          ))}
          {v.images.length < 6 && (
            <button type="button" onClick={() => file.current?.click()} className="grid size-24 place-items-center rounded-2xl border-2 border-dashed border-line text-muted">
              {busy ? <Loader2 className="size-6 animate-spin" /> : <ImagePlus className="size-6" />}
            </button>
          )}
        </div>
        <input ref={file} type="file" accept="image/*" multiple className="hidden" onChange={(e) => e.target.files && void upload(e.target.files)} />
      </section>

      <Button size="lg" className="h-14 text-[16px]" onClick={submit} disabled={pending || busy}>
        {pending ? <Loader2 className="animate-spin" /> : <Check />} Katalogga qo‘shish
      </Button>
      <p className="-mt-3 text-center text-[12.5px] text-muted">Paketlar, band kunlar va xaritani keyin “Tahrirlash”da qo‘shasiz.</p>
    </div>
  );
}
