"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, Check, Link2, Loader2, MapPin, Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { addEvent, deleteEvent, moveEvent, saveEvent, type EventInput } from "@/app/actions/wedding";
import type { EventRow } from "@/lib/queries";
import { coordsFromMapUrl, googleMapUrl, toDateInput, yandexMapUrl } from "@/lib/utils";
import { EVENT_KINDS } from "@/lib/wedding-data";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/field";
import { Map } from "@/components/map/map";
import { DatePicker } from "@/components/ui/date-picker";
import { TimePicker } from "@/components/ui/time-picker";

export function EventsEditor({ weddingId, events, readOnly }: { weddingId: string; events: EventRow[]; readOnly?: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [kind, setKind] = useState("fotiha");

  return (
    <div className="flex flex-col gap-5">
      {events.map((e, i) => (
        <EventCard
          key={e.id}
          event={e}
          index={i}
          isFirst={i === 0}
          isLast={i === events.length - 1}
          readOnly={readOnly}
          onMove={(d) => start(async () => { await moveEvent(e.id, d); router.refresh(); })}
          onDelete={() => {
            if (confirm(`“${e.title}” o‘chirilsinmi?`)) start(async () => { await deleteEvent(e.id); router.refresh(); });
          }}
        />
      ))}

      {readOnly && (
        <div className="order-first rounded-xl bg-gold-50 px-4 py-3 text-[13px] text-ink-2 ring-1 ring-gold-100">
          Tadbirlarni faqat to‘y egasi va tomon boshliqlari o‘zgartiradi. Siz ko‘rish rejimidasiz.
        </div>
      )}
      {!readOnly && <Card className="flex flex-col gap-3 border-dashed p-4 sm:flex-row sm:items-center sm:p-5">
        <div className="flex-1">
          <div className="text-[14px] font-bold">Yana tadbir qo‘shish</div>
          <div className="text-[12.5px] text-muted">Fotiha, qiz bazmi, nikoh, kelin salom…</div>
        </div>
        <div className="flex gap-2">
          <div className="w-48">
            <Select value={kind} onChange={(e) => setKind(e.target.value)}>
              {EVENT_KINDS.map((k) => (
                <option key={k.id} value={k.id}>{k.label}</option>
              ))}
            </Select>
          </div>
          <Button onClick={() => start(async () => { await addEvent(weddingId, kind); router.refresh(); })} disabled={pending}>
            {pending ? <Loader2 className="animate-spin" /> : <Plus />} Qo‘shish
          </Button>
        </div>
      </Card>}
    </div>
  );
}

type Hit = { display_name: string; lat: string; lon: string };

function EventCard({
  event,
  index,
  isFirst,
  isLast,
  onMove,
  onDelete,
  readOnly,
}: {
  event: EventRow;
  index: number;
  isFirst: boolean;
  isLast: boolean;
  readOnly?: boolean;
  onMove: (d: -1 | 1) => void;
  onDelete: () => void;
}) {
  const router = useRouter();
  const [saving, start] = useTransition();
  const [v, setV] = useState<EventInput>({
    kind: event.kind,
    title: event.title,
    date: toDateInput(event.date) || null,
    time: event.time,
    placeName: event.placeName,
    address: event.address,
    lat: event.lat,
    lng: event.lng,
    mapUrl: event.mapUrl,
  });
  const [dirty, setDirty] = useState(false);
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<Hit[]>([]);
  const [searching, setSearching] = useState(false);
  const set = (p: Partial<EventInput>) => {
    setV((s) => ({ ...s, ...p }));
    setDirty(true);
  };

  const search = async () => {
    if (q.trim().length < 3) return;
    setSearching(true);
    try {
      const r = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&limit=5&countrycodes=uz&accept-language=uz&q=${encodeURIComponent(q)}`,
      );
      const data: Hit[] = await r.json();
      setHits(data);
      if (!data.length) toast("Hech narsa topilmadi. Xaritani bosib belgilang.");
    } catch {
      toast.error("Qidiruv ishlamadi");
    } finally {
      setSearching(false);
    }
  };

  const fromLink = (url: string) => {
    const c = coordsFromMapUrl(url);
    set({ mapUrl: url, ...(c ?? {}) });
    if (url && !c) toast("Havoladan koordinata topilmadi — xaritada nuqtani bosib belgilang.");
  };

  const save = () =>
    start(async () => {
      await saveEvent(event.id, v);
      setDirty(false);
      toast.success("Tadbir saqlandi");
      router.refresh();
    });

  return (
    <Card className="overflow-hidden">
      <div className="flex items-center gap-3 border-b border-line px-4 py-3 sm:px-6">
        <span className="grid size-8 place-items-center rounded-lg bg-gold-50 font-display text-[17px] font-bold text-gold-600 ring-1 ring-gold-100">
          {index + 1}
        </span>
        <div className="min-w-0 flex-1 truncate text-[15px] font-bold">{v.title || "Tadbir"}</div>
        <div className={readOnly ? "hidden" : "flex items-center gap-0.5"}>
          <IconBtn disabled={isFirst} onClick={() => onMove(-1)} label="Yuqoriga"><ArrowUp /></IconBtn>
          <IconBtn disabled={isLast} onClick={() => onMove(1)} label="Pastga"><ArrowDown /></IconBtn>
          <IconBtn onClick={onDelete} label="O‘chirish" danger><Trash2 /></IconBtn>
        </div>
      </div>

      <fieldset disabled={readOnly} className="grid min-w-0 grid-cols-1 gap-5 p-4 sm:p-6 lg:grid-cols-[1fr_1.1fr]">
        <div className="flex flex-col gap-3.5">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Turi">
              <Select
                value={v.kind}
                onChange={(e) => {
                  const k = EVENT_KINDS.find((x) => x.id === e.target.value);
                  set({ kind: e.target.value, title: k && k.id !== "boshqa" ? k.label : v.title });
                }}
              >
                {EVENT_KINDS.map((k) => (
                  <option key={k.id} value={k.id}>{k.label}</option>
                ))}
              </Select>
            </Field>
            <Field label="Nomi (taklifnomada)">
              <Input value={v.title} onChange={(e) => set({ title: e.target.value })} />
            </Field>
            <Field label="Sana">
              <DatePicker value={v.date ?? ""} onChange={(d) => set({ date: d || null })} />
            </Field>
            <Field label="Vaqt">
              <TimePicker value={v.time ?? ""} onChange={(t) => set({ time: t || null })} />
            </Field>
          </div>
          <Field label="Joy nomi" hint="Masalan: “Navro‘z” to‘yxonasi yoki Kuyovning uyi">
            <Input value={v.placeName ?? ""} onChange={(e) => set({ placeName: e.target.value })} placeholder="“Navro‘z” to‘yxonasi" />
          </Field>
          <Field label="Manzil">
            <Input value={v.address ?? ""} onChange={(e) => set({ address: e.target.value })} placeholder="Toshkent, Chilonzor tumani, Bunyodkor ko‘chasi, 15" />
          </Field>
          <Field label="Yandex yoki Google xarita havolasi" hint="Havolani joylasangiz, nuqta avtomatik aniqlanadi">
            <div className="relative">
              <Link2 className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-faint" />
              <Input value={v.mapUrl ?? ""} onChange={(e) => fromLink(e.target.value)} placeholder="https://yandex.uz/maps/…" className="pl-10" />
            </div>
          </Field>
        </div>

        <div className="flex flex-col gap-3">
          <div className="relative">
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-faint" />
                <Input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      search();
                    }
                  }}
                  placeholder="Manzilni qidiring yoki xaritani bosing"
                  className="pl-10"
                />
              </div>
              <Button variant="secondary" onClick={search} disabled={searching} type="button">
                {searching ? <Loader2 className="animate-spin" /> : "Izlash"}
              </Button>
            </div>
            {hits.length > 0 && (
              <ul className="absolute inset-x-0 top-12 z-[500] overflow-hidden rounded-xl border border-line bg-surface shadow-lift">
                {hits.map((h) => (
                  <li key={h.lat + h.lon}>
                    <button
                      type="button"
                      onClick={() => {
                        set({ lat: Number(h.lat), lng: Number(h.lon), address: v.address || h.display_name.split(",").slice(0, 3).join(",") });
                        setHits([]);
                      }}
                      className="flex w-full items-start gap-2 px-3.5 py-2.5 text-left text-[13px] hover:bg-paper"
                    >
                      <MapPin className="mt-0.5 size-4 shrink-0 text-gold" />
                      <span className="line-clamp-2">{h.display_name}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="relative h-[280px] overflow-hidden rounded-xl ring-1 ring-line lg:h-full lg:min-h-[300px]">
            <Map lat={v.lat} lng={v.lng} onPick={readOnly ? undefined : (lat, lng) => set({ lat, lng })} />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-[12.5px]">
            {v.lat !== null && v.lng !== null ? (
              <span className="inline-flex items-center gap-3">
                <a href={yandexMapUrl(v.lat, v.lng)} target="_blank" className="font-semibold text-brand hover:underline">Yandex’da tekshirish</a>
                <a href={googleMapUrl(v.lat, v.lng)} target="_blank" className="font-semibold text-brand hover:underline">Google’da tekshirish</a>
              </span>
            ) : (
              <span className="text-muted">Nuqta belgilanmagan</span>
            )}
          </div>
        </div>
      </fieldset>

      <div className={readOnly ? "hidden" : "flex items-center justify-end gap-3 border-t border-line bg-paper/60 px-4 py-3 sm:px-6"}>
        {dirty && <span className="text-[12.5px] font-medium text-gold-600">Saqlanmagan o‘zgarishlar bor</span>}
        <Button onClick={save} disabled={saving || !dirty} size="sm">
          {saving ? <Loader2 className="animate-spin" /> : <Check />} Saqlash
        </Button>
      </div>
    </Card>
  );
}

function IconBtn({ children, onClick, label, disabled, danger }: { children: React.ReactNode; onClick: () => void; label: string; disabled?: boolean; danger?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className={`grid size-8 place-items-center rounded-lg text-muted transition disabled:opacity-30 [&_svg]:size-4 ${danger ? "hover:bg-rose-50 hover:text-rose" : "hover:bg-line-2 hover:text-ink"}`}
    >
      {children}
    </button>
  );
}
