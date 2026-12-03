"use client";

import { useRef, useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight, ImagePlus, Loader2, Plus, Save, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { vendorPhotoProblem } from "@/lib/image-check";
import { deleteVendor, saveVendor, type VendorInput } from "@/app/actions/vendors";
import { MONTHS, cn, coordsFromMapUrl, formatNumber, parseNumber } from "@/lib/utils";
import { REGIONS, VENDOR_CATEGORIES } from "@/lib/wedding-data";
import { districtsOf } from "@/lib/districts";
import { Card, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Switch, Textarea } from "@/components/ui/field";
import { Map } from "@/components/map/map";

type Unit = "FIXED" | "PER_PERSON" | "PER_HOUR";
type Pkg = { name: string; description: string; price: number; unit: Unit };
export type VendorFormValue = Omit<VendorInput, "packages"> & { packages: Pkg[]; busyDates: string[]; images: string[]; tags: string[] };

const UNITS: [Unit, string][] = [
  ["FIXED", "Umumiy narx"],
  ["PER_PERSON", "Kishi boshiga"],
  ["PER_HOUR", "Soatiga"],
];

/** Small round “remove” control over a photo: the visible dot is 24px, the hit area 40px. */
const removeDot = "absolute right-0 top-0 grid size-10 place-items-center";
const removeDotInner = "grid size-6 place-items-center rounded-full bg-ink/70 text-white";

export function VendorForm({ id, initial }: { id: string | null; initial: VendorFormValue }) {
  const router = useRouter();
  const [v, setV] = useState<VendorFormValue>(initial);
  const [pending, start] = useTransition();
  const [tag, setTag] = useState("");
  const set = (p: Partial<VendorFormValue>) => setV((s) => ({ ...s, ...p }));

  const save = () =>
    start(async () => {
      const r = await saveVendor(id, v);
      if (r.error) return void toast.error(r.error);
      toast.success("Saqlandi");
      if (!id) router.replace(`/admin/xizmatlar/${r.id}`);
      else router.refresh();
    });

  const saveLabel = (
    <>
      {pending ? <Loader2 className="animate-spin" /> : <Save />} Saqlash
    </>
  );

  return (
    <div className="-mb-6 lg:-mb-8 xl:mb-0">
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex flex-col gap-5">
          <Card>
            <CardHeader title="Asosiy ma’lumot" />
            <div className="grid gap-4 p-5 sm:grid-cols-2 sm:p-6">
              <Field label="Nomi" className="sm:col-span-2">
                <Input value={v.name} onChange={(e) => set({ name: e.target.value })} placeholder="Masalan: Oq Saroy to‘yxonasi" />
              </Field>
              <Field label="Kategoriya">
                <Select value={v.category} onChange={(e) => set({ category: e.target.value })}>
                  {VENDOR_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>{c.label}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Hudud">
                <Select value={v.region} onChange={(e) => set({ region: e.target.value, district: "" })}>
                  {REGIONS.map((r) => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Tuman">
                <Select value={v.district ?? ""} onChange={(e) => set({ district: e.target.value })}>
                  <option value="">Tanlang</option>
                  {[...new Set([...(v.district && !districtsOf(v.region).includes(v.district) ? [v.district] : []), ...districtsOf(v.region)])].map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Manzil">
                <Input value={v.address ?? ""} onChange={(e) => set({ address: e.target.value })} placeholder="Ko‘cha, uy" />
              </Field>
              <Field label="Tavsif" className="sm:col-span-2">
                <Textarea rows={5} value={v.description ?? ""} onChange={(e) => set({ description: e.target.value })} />
              </Field>
              {/* Not a <Field>: a <label> around the chips would forward its clicks to the first “remove” button. */}
              <div className="flex flex-col gap-1.5 sm:col-span-2">
                <label htmlFor="vendor-tag" className="text-[13px] font-medium text-ink-2">Teglar</label>
                <div className="flex min-h-11 flex-wrap items-center gap-1.5 rounded-xl border border-line bg-surface p-1.5 transition hover:border-faint focus-within:border-brand focus-within:shadow-ring">
                  {v.tags.map((t) => (
                    <span key={t} className="inline-flex h-8 items-center rounded-full bg-line-2 pl-3 text-[13px] font-medium">
                      {t}
                      <button
                        type="button"
                        onClick={() => set({ tags: v.tags.filter((x) => x !== t) })}
                        className="relative grid size-8 place-items-center rounded-full text-muted transition-colors after:absolute after:-inset-1 hover:text-ink"
                        aria-label={`${t} — o‘chirish`}
                      >
                        <X className="size-3.5" />
                      </button>
                    </span>
                  ))}
                  <input
                    id="vendor-tag"
                    value={tag}
                    onChange={(e) => setTag(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && tag.trim()) {
                        e.preventDefault();
                        set({ tags: [...new Set([...v.tags, tag.trim()])] });
                        setTag("");
                      }
                    }}
                    className="h-8 min-w-28 flex-1 bg-transparent px-2 text-base text-ink outline-none placeholder:text-faint sm:text-[15px]"
                    placeholder="Teg…"
                  />
                </div>
                <span className="text-[13px] leading-snug text-muted">Enter bosib qo‘shing: Avtoturargoh, LED ekran…</span>
              </div>
            </div>
          </Card>

          <Card>
            <CardHeader title="Narx va sig‘im" />
            <div className="grid gap-4 p-5 sm:grid-cols-4 sm:p-6">
              <Field label="Narxi (dan)" className="sm:col-span-2">
                <Input inputMode="numeric" value={v.priceFrom ? formatNumber(v.priceFrom) : ""} onChange={(e) => set({ priceFrom: parseNumber(e.target.value) })} className="tnum" />
              </Field>
              <Field label="Birlik" className="sm:col-span-2">
                <Select value={v.priceUnit} onChange={(e) => set({ priceUnit: e.target.value as Unit })}>
                  {UNITS.map(([u, l]) => (
                    <option key={u} value={u}>{l}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Sig‘im (min)">
                <Input type="number" value={v.capacityMin ?? ""} onChange={(e) => set({ capacityMin: e.target.value ? Number(e.target.value) : null })} className="tnum" />
              </Field>
              <Field label="Sig‘im (max)">
                <Input type="number" value={v.capacityMax ?? ""} onChange={(e) => set({ capacityMax: e.target.value ? Number(e.target.value) : null })} className="tnum" />
              </Field>
              <Field label="Reyting (0–5)">
                <Input type="number" step="0.1" min={0} max={5} value={v.rating ?? 0} onChange={(e) => set({ rating: Number(e.target.value) })} className="tnum" />
              </Field>
            </div>
            <div className="border-t border-line p-5 sm:p-6">
              <div className="flex items-center justify-between gap-3">
                <h4 className="text-[15px] font-semibold tracking-tight">Paketlar</h4>
                <Button size="sm" variant="secondary" type="button" onClick={() => set({ packages: [...v.packages, { name: "", description: "", price: 0, unit: "FIXED" }] })}>
                  <Plus /> Paket
                </Button>
              </div>
              {v.packages.length > 0 && (
                <div className="mt-4 flex flex-col gap-3">
                  {v.packages.map((p, i) => {
                    const upd = (q: Partial<Pkg>) => set({ packages: v.packages.map((x, j) => (j === i ? { ...x, ...q } : x)) });
                    return (
                      <div key={i} className="grid grid-cols-2 gap-2 rounded-xl border border-line bg-paper p-3 sm:grid-cols-[minmax(0,1fr)_9rem_10.5rem_2.5rem]">
                        <div className="col-span-2 flex gap-2 sm:contents">
                          <Input value={p.name} onChange={(e) => upd({ name: e.target.value })} placeholder="Paket nomi" aria-label="Paket nomi" className="min-w-0" />
                          <button
                            type="button"
                            onClick={() => set({ packages: v.packages.filter((_, j) => j !== i) })}
                            className="grid size-11 shrink-0 place-items-center rounded-lg text-muted transition-colors hover:bg-rose-50 hover:text-rose sm:order-1 sm:w-10"
                            aria-label="Paketni o‘chirish"
                          >
                            <Trash2 className="size-4" />
                          </button>
                        </div>
                        <Input inputMode="numeric" value={p.price ? formatNumber(p.price) : ""} onChange={(e) => upd({ price: parseNumber(e.target.value) })} placeholder="Narx" aria-label="Narx" className="tnum" />
                        <Select value={p.unit} onChange={(e) => upd({ unit: e.target.value as Unit })} aria-label="Birlik">
                          {UNITS.map(([u, l]) => (
                            <option key={u} value={u}>{l}</option>
                          ))}
                        </Select>
                        <Input value={p.description} onChange={(e) => upd({ description: e.target.value })} placeholder="Qisqa izoh (ixtiyoriy)" aria-label="Qisqa izoh" className="col-span-2 sm:order-2 sm:col-span-4" />
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </Card>

          <Card>
            <CardHeader title="Band kunlar" description="Kunni bosing — band/bo‘sh almashadi. Mijozlar qidiruvida band kunlari chiqmaydi." />
            <div className="p-5 sm:p-6">
              <BusyEditor value={v.busyDates} onChange={(d) => set({ busyDates: d })} />
            </div>
          </Card>

          <Card className="overflow-hidden">
            <CardHeader title="Xaritadagi joyi" description="Xaritani bosing yoki Google/Yandex havolasini joylang" />
            <div className="p-5 sm:px-6">
              <Input placeholder="https://yandex.uz/maps/…" aria-label="Xarita havolasi" onChange={(e) => { const c = coordsFromMapUrl(e.target.value); if (c) set({ lat: c.lat, lng: c.lng }); }} />
            </div>
            <div className="h-72 border-t border-line">
              <Map lat={v.lat ?? null} lng={v.lng ?? null} onPick={(lat, lng) => set({ lat, lng })} />
            </div>
          </Card>
        </div>

        <div>
          <div className="grid items-start gap-5 sm:grid-cols-2 xl:sticky xl:top-8 xl:grid-cols-1">
            <SideCard title="Rasmlar">
              <ImageUpload label="Muqova rasmi" value={v.coverImage ?? null} onChange={(u) => set({ coverImage: u })} />
              <div className="mt-3 grid grid-cols-3 gap-2">
                {v.images.map((img) => (
                  <div key={img} className="relative aspect-square overflow-hidden rounded-lg bg-line-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={img} alt="" className="size-full object-cover" />
                    <button type="button" onClick={() => set({ images: v.images.filter((x) => x !== img) })} className={removeDot} aria-label="Rasmni o‘chirish">
                      <span className={removeDotInner}><X className="size-3.5" /></span>
                    </button>
                  </div>
                ))}
                <ImageUpload compact value={null} onChange={(u) => u && set({ images: [...v.images, u] })} />
              </div>
            </SideCard>

            <SideCard title="Bog‘lanish">
              <div className="flex flex-col gap-4">
                <Field label="Telefon">
                  <Input inputMode="tel" value={v.phone ?? ""} onChange={(e) => set({ phone: e.target.value })} placeholder="+998 90 …" className="tnum" />
                </Field>
                <Field label="Telegram">
                  <Input value={v.telegram ?? ""} onChange={(e) => set({ telegram: e.target.value })} placeholder="@username" />
                </Field>
                <Field label="Instagram">
                  <Input value={v.instagram ?? ""} onChange={(e) => set({ instagram: e.target.value })} placeholder="@username" />
                </Field>
              </div>
            </SideCard>

            {/* Visibility and actions: first in the desktop side column (always in view), last on phones. */}
            <Card className="flex flex-col gap-4 p-5 sm:col-span-2 xl:order-first xl:col-span-1">
              <Switch checked={!!v.isActive} onChange={(x) => set({ isActive: x })} label="Katalogda ko‘rsatish" />
              <Switch checked={!!v.isVerified} onChange={(x) => set({ isVerified: x })} label="Tasdiqlangan belgisi" description="Hujjatlari tekshirilgan" />
              <Button onClick={save} disabled={pending} size="lg" className="hidden xl:inline-flex">
                {saveLabel}
              </Button>
              {id && (
                <Button
                  variant="danger"
                  size="sm"
                  className="self-start xl:self-auto"
                  onClick={() => confirm("Xizmat butunlay o‘chirilsinmi?") && start(async () => { await deleteVendor(id); router.replace("/admin/xizmatlar?tab=hammasi"); })}
                >
                  <Trash2 /> O‘chirish
                </Button>
              )}
            </Card>
          </div>
        </div>
      </div>

      {/* One-column layout (below xl): the form is long, so “Saqlash” stays in reach at the bottom of the screen. */}
      <div className="sticky bottom-0 z-30 -mx-4 mt-5 border-t border-line bg-surface px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 shadow-lift sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8 xl:hidden">
        <Button onClick={save} disabled={pending} size="lg" className="w-full">
          {saveLabel}
        </Button>
      </div>
    </div>
  );
}

function SideCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card className="p-5">
      <h3 className="mb-4 text-base font-semibold tracking-tight">{title}</h3>
      {children}
    </Card>
  );
}

function ImageUpload({ value, onChange, label, compact }: { value: string | null; onChange: (u: string | null) => void; label?: string; compact?: boolean }) {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const upload = async (f: File) => {
    const bad = await vendorPhotoProblem(f);
    if (bad) return void toast.error(bad, { duration: 8000 });
    setBusy(true);
    const fd = new FormData();
    fd.append("file", f);
    const r = await fetch("/api/upload", { method: "POST", body: fd });
    const j = await r.json();
    setBusy(false);
    if (!r.ok) return void toast.error(j.error ?? "Yuklanmadi");
    onChange(j.url);
  };
  return (
    <>
      <input ref={ref} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
      {value ? (
        <div className="relative aspect-4/3 overflow-hidden rounded-xl bg-line-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={value} alt="" className="size-full object-cover" />
          <button type="button" onClick={() => onChange(null)} className={removeDot} aria-label="Rasmni o‘chirish">
            <span className={removeDotInner}><X className="size-3.5" /></span>
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => ref.current?.click()}
          aria-label={compact ? "Rasm yuklash" : undefined}
          className={cn(
            "flex flex-col items-center justify-center gap-1.5 border border-dashed border-line text-[13px] font-medium text-muted transition-colors hover:border-faint hover:text-ink",
            compact ? "aspect-square rounded-lg" : "aspect-4/3 w-full rounded-xl",
          )}
        >
          {busy ? <Loader2 className="size-5 animate-spin" /> : <ImagePlus className="size-5" />}
          {!compact && (label ?? "Rasm yuklash")}
        </button>
      )}
    </>
  );
}

function BusyEditor({ value, onChange }: { value: string[]; onChange: (d: string[]) => void }) {
  const set = new Set(value);
  const now = new Date();
  const [view, setView] = useState({ y: now.getFullYear(), m: now.getMonth() });
  const months = [0, 1, 2].map((i) => {
    const d = new Date(Date.UTC(view.y, view.m + i, 1));
    return { y: d.getUTCFullYear(), m: d.getUTCMonth() };
  });
  const toggle = (iso: string) => onChange(set.has(iso) ? value.filter((x) => x !== iso) : [...value, iso].sort());
  const step = "grid size-10 place-items-center rounded-full text-ink-2 transition-colors hover:bg-line-2 hover:text-ink";

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <button type="button" onClick={() => setView((v) => ({ y: v.m === 0 ? v.y - 1 : v.y, m: (v.m + 11) % 12 }))} className={cn(step, "-ml-2")} aria-label="Oldingi oy">
          <ChevronLeft className="size-5" />
        </button>
        <span className="text-[13px] text-muted">Band kunlar: <span className="font-semibold text-ink tnum">{value.length}</span></span>
        <button type="button" onClick={() => setView((v) => ({ y: v.m === 11 ? v.y + 1 : v.y, m: (v.m + 1) % 12 }))} className={cn(step, "-mr-2")} aria-label="Keyingi oy">
          <ChevronRight className="size-5" />
        </button>
      </div>
      <div className="grid gap-6 sm:grid-cols-3">
        {months.map(({ y, m }) => {
          const first = (new Date(Date.UTC(y, m, 1)).getUTCDay() + 6) % 7;
          const days = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
          return (
            <div key={`${y}-${m}`}>
              <div className="mb-2 text-center text-[13px] font-semibold capitalize">{MONTHS[m]} {y}</div>
              <div className="grid grid-cols-7 gap-1">
                {Array.from({ length: first }).map((_, i) => <span key={`e${i}`} />)}
                {Array.from({ length: days }, (_, i) => {
                  const iso = `${y}-${String(m + 1).padStart(2, "0")}-${String(i + 1).padStart(2, "0")}`;
                  const b = set.has(iso);
                  return (
                    <button
                      key={iso}
                      type="button"
                      onClick={() => toggle(iso)}
                      aria-pressed={b}
                      className={cn("grid h-10 place-items-center rounded-lg text-[13px] font-medium tnum transition-colors sm:h-8", b ? "bg-rose font-semibold text-white" : "bg-paper text-ink-2 hover:bg-rose-50 hover:text-rose")}
                    >
                      {i + 1}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
