"use client";

import { useState, useTransition } from "react";
import { Check, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { requestLead } from "@/app/actions/leads";
import { Sheet } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/field";
import { DatePicker } from "@/components/ui/date-picker";

export type LeadPrefill = { name: string; phone: string; date: string | null; guests: number | null; region: string | null; weddingId: string | null };

export function LeadButton({ vendorId, vendorName, prefill }: { vendorId: string; vendorName: string; prefill: LeadPrefill }) {
  const [open, setOpen] = useState(false);
  const [f, setF] = useState(prefill);
  const [note, setNote] = useState("");
  const [done, setDone] = useState(false);
  const [pending, start] = useTransition();
  const submit = () =>
    start(async () => {
      const r = await requestLead({ vendorId, name: f.name, phone: f.phone, date: f.date, guests: f.guests, region: f.region, note, weddingId: f.weddingId });
      if (r.error) return void toast.error(r.error);
      setDone(true);
    });
  return (
    <>
      <Button size="lg" className="w-full" onClick={() => setOpen(true)}>
        Narxini so‘rash
      </Button>
      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title={done ? "Zayavka yuborildi" : vendorName}
        footer={
          done ? (
            <Button size="lg" variant="secondary" className="w-full" onClick={() => setOpen(false)}>
              Yopish
            </Button>
          ) : (
            <Button size="lg" className="w-full" onClick={submit} disabled={pending}>
              {pending && <Loader2 className="animate-spin" />} Zayavka yuborish
            </Button>
          )
        }
      >
        {done ? (
          <div className="flex gap-3 pb-2">
            <Check className="mt-0.5 size-5 shrink-0 text-ok" strokeWidth={2.5} />
            <p className="text-[15px] leading-relaxed text-ink-2">Zayavkangiz xizmat ko‘rsatuvchining Telegram’iga yuborildi. Tez orada siz bilan bog‘lanishadi.</p>
          </div>
        ) : (
          <div className="flex flex-col gap-4 pb-2">
            <p className="text-sm leading-relaxed text-muted">To‘y sanasi va mehmonlar soni bilan tayyor zayavka xizmat ko‘rsatuvchiga darhol yetib boradi — narx va bo‘sh kunlarni o‘zi yozadi.</p>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Ismingiz">
                <Input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} autoComplete="name" />
              </Field>
              <Field label="Telefon">
                <Input value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} inputMode="tel" autoComplete="tel" placeholder="+998 90 123 45 67" />
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field label="To‘y sanasi">
                <DatePicker value={f.date} onChange={(v) => setF({ ...f, date: v })} minToday />
              </Field>
              <Field label="Mehmonlar">
                <Input value={f.guests ?? ""} onChange={(e) => setF({ ...f, guests: Number(e.target.value.replace(/\D/g, "")) || null })} inputMode="numeric" placeholder="300" className="tnum" />
              </Field>
            </div>
            <Field label="Izoh (ixtiyoriy)">
              <Textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} placeholder="Masalan: menyu narxlari va zal sig‘imi kerak" />
            </Field>
          </div>
        )}
      </Sheet>
    </>
  );
}
