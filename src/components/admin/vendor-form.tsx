"use client";

import { useRef, useState, useTransition } from "react";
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

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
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
            <Field label="Teglar" className="sm:col-span-2" hint="Enter bosib qo‘shing: Avtoturargoh, LED ekran…">
              <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-line bg-surface p-2">
                {v.tags.map((t) => (
                  <span key={t} className="inline-flex items-center gap-1 rounded-full bg-line-2 px-2.5 py-1 text-[12.5px] font-semibold">
                    {t}
                    <button type="button" onClick={() => set({ tags: v.tags.filter((x) => x !== t) })}><X className="size-3" /></button>
                  </span>
                ))}
                <input
                  value={tag}
                  onChange={(e) => setTag(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && tag.trim()) {
                      e.preventDefault();
                      set({ tags: [...new Set([...v.tags, tag.trim()])] });
                      setTag("");
                    }
                  }}
                  className="h-7 min-w-[120px] flex-1 bg-transparent px-1 text-[13.5px] outline-none"
                  placeholder="Teg…"
                />
              </div>
            </Field>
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
              <Input type="number" value={v.capacityMin ?? ""} onChange={(e) => set({ capacityMin: e.target.value ? Number(e.target.value) : null })} />
            </Field>
            <Field label="Sig‘im (max)">
              <Input type="number" value={v.capacityMax ?? ""} onChange={(e) => set({ capacityMax: e.target.value ? Number(e.target.value) : null })} />
            </Field>
            <Field label="Reyting (0–5)">
              <Input type="number" step="0.1" min={0} max={5} value={v.rating ?? 0} onChange={(e) => set({ rating: Number(e.target.value) })} />
            </Field>
          </div>
          <div className="border-t border-line px-5 py-4 sm:px-6">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-[14px] font-bold">Paketlar</span>
              <Button size="sm" variant="secondary" type="button" onClick={() => set({ packages: [...v.packages, { name: "", description: "", price: 0, unit: "FIXED" }] })}>
                <Plus /> Paket
              </Button>
            </div>
            <div className="flex flex-col gap-2">
              {v.packages.map((p, i) => {
                const upd = (q: Partial<Pkg>) => set({ packages: v.packages.map((x, j) => (j === i ? { ...x, ...q } : x)) });
                return (
                  <div key={i} className="grid gap-2 rounded-xl border border-line bg-paper/60 p-3 sm:grid-cols-[1fr_140px_140px_36px]">
                    <Input value={p.name} onChange={(e) => upd({ name: e.target.value })} placeholder="Paket nomi" className="h-10" />
                    <Input inputMode="numeric" value={p.price ? formatNumber(p.price) : ""} onChange={(e) => upd({ price: parseNumber(e.target.value) })} placeholder="Narx" className="h-10 tnum" />
                    <Select value={p.unit} onChange={(e) => upd({ unit: e.target.value as Unit })} className="h-10">
                      {UNITS.map(([u, l]) => (
                        <option key={u} value={u}>{l}</option>
                      ))}
                    </Select>
                    <button type="button" onClick={() => set({ packages: v.packages.filter((_, j) => j !== i) })} className="grid size-10 place-items-center rounded-lg text-faint hover:bg-rose-50 hover:text-rose">
                      <Trash2 className="size-4" />
                    </button>
                    <Input value={p.description} onChange={(e) => upd({ description: e.target.value })} placeholder="Qisqa izoh (ixtiyoriy)" className="h-10 sm:col-span-4" />
                  </div>
                );
              })}
            </div>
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
          <div className="p-5 pb-3 sm:px-6">
            <Input placeholder="https://yandex.uz/maps/…" onChange={(e) => { const c = coordsFromMapUrl(e.target.value); if (c) set({ lat: c.lat, lng: c.lng }); }} />
          </div>
          <div className="h-72">
            <Map lat={v.lat ?? null} lng={v.lng ?? null} onPick={(lat, lng) => set({ lat, lng })} />
          </div>
        </Card>
      </div>

      <div className="flex flex-col gap-5">
        <div className="flex flex-col gap-5 lg:sticky lg:top-24">
          <Card className="p-5">
            <div className="mb-3 text-[14px] font-bold">Rasmlar</div>
            <ImageUpload label="Muqova rasmi" value={v.coverImage ?? null} onChange={(u) => set({ coverImage: u })} />
            <div className="mt-3 grid grid-cols-3 gap-2">
              {v.images.map((img) => (
                <div key={img} className="group relative aspect-square overflow-hidden rounded-lg">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={img} alt="" className="size-full object-cover" />
                  <button type="button" onClick={() => set({ images: v.images.filter((x) => x !== img) })} className="absolute right-1 top-1 grid size-6 place-items-center rounded-full bg-ink/70 text-white opacity-0 group-hover:opacity-100">
                    <X className="size-3.5" />
                  </button>
                </div>
              ))}
              <ImageUpload compact value={null} onChange={(u) => u && set({ images: [...v.images, u] })} />
            </div>
          </Card>
          <Card className="p-5">
            <div className="mb-3 text-[14px] font-bold">Bog‘lanish</div>
            <div className="flex flex-col gap-3">
              <Input value={v.phone ?? ""} onChange={(e) => set({ phone: e.target.value })} placeholder="Telefon: +998 90 …" />
              <Input value={v.telegram ?? ""} onChange={(e) => set({ telegram: e.target.value })} placeholder="Telegram: @username" />
              <Input value={v.instagram ?? ""} onChange={(e) => set({ instagram: e.target.value })} placeholder="Instagram: @username" />
            </div>
          </Card>
          <Card className="flex flex-col gap-4 p-5">
            <Switch checked={!!v.isActive} onChange={(x) => set({ isActive: x })} label="Katalogda ko‘rsatish" />
            <Switch checked={!!v.isVerified} onChange={(x) => set({ isVerified: x })} label="Tasdiqlangan belgisi" description="Hujjatlari tekshirilgan" />
            <Button onClick={save} disabled={pending} size="lg">
              {pending ? <Loader2 className="animate-spin" /> : <Save />} Saqlash
            </Button>
            {id && (
              <Button
                variant="danger"
                size="sm"
                onClick={() => confirm("Xizmat butunlay o‘chirilsinmi?") && start(async () => { await deleteVendor(id); router.replace("/admin/xizmatlar?tab=hammasi"); })}
              >
                <Trash2 /> O‘chirish
              </Button>
            )}
          </Card>
        </div>
      </div>
    </div>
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
        <div className="group relative aspect-[4/3] overflow-hidden rounded-xl">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={value} alt="" className="size-full object-cover" />
          <button type="button" onClick={() => onChange(null)} className="absolute right-2 top-2 grid size-7 place-items-center rounded-full bg-ink/70 text-white">
            <X className="size-4" />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => ref.current?.click()}
          className={cn("flex flex-col items-center justify-center gap-1.5 rounded-xl border-[1.5px] border-dashed border-line text-[12.5px] font-semibold text-muted transition hover:border-brand hover:text-brand", compact ? "aspect-square" : "aspect-[4/3] w-full")}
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

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <button type="button" onClick={() => setView((v) => ({ y: v.m === 0 ? v.y - 1 : v.y, m: (v.m + 11) % 12 }))} className="grid size-8 place-items-center rounded-lg hover:bg-line-2"><ChevronLeft className="size-4" /></button>
        <span className="text-[12.5px] text-muted">Band kunlar: <b className="text-ink">{value.length}</b></span>
        <button type="button" onClick={() => setView((v) => ({ y: v.m === 11 ? v.y + 1 : v.y, m: (v.m + 1) % 12 }))} className="grid size-8 place-items-center rounded-lg hover:bg-line-2"><ChevronRight className="size-4" /></button>
      </div>
      <div className="grid gap-5 sm:grid-cols-3">
        {months.map(({ y, m }) => {
          const first = (new Date(Date.UTC(y, m, 1)).getUTCDay() + 6) % 7;
          const days = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
          return (
            <div key={`${y}-${m}`}>
              <div className="mb-2 text-center text-[13px] font-bold capitalize">{MONTHS[m]} {y}</div>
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
                      className={cn("grid h-7 place-items-center rounded-md text-[12px] font-semibold tnum transition", b ? "bg-rose text-white" : "bg-paper hover:bg-rose-50 hover:text-rose")}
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
