"use client";

import { useActionState, useState } from "react";
import { Loader2, Sparkles } from "lucide-react";
import { createWedding, type FormState } from "@/app/actions/wedding";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { DatePicker } from "@/components/ui/date-picker";
import { cn, formatNumber, parseNumber } from "@/lib/utils";
import { WHO_OPTIONS } from "@/lib/wedding-data";

export function CreateWeddingForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(createWedding, undefined);
  const [budget, setBudget] = useState("");
  const [who, setWho] = useState<string>("kuyov");
  const side = WHO_OPTIONS.find((w) => w.id === who)?.side;

  return (
    <form action={action} className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-3">
        <Field label="Kuyov">
          <Input name="groomName" placeholder="Aziz" required />
        </Field>
        <Field label="Kelin">
          <Input name="brideName" placeholder="Madina" required />
        </Field>
      </div>

      <div>
        <div className="mb-1.5 text-[13px] font-semibold text-ink-2">Siz kimsiz?</div>
        <input type="hidden" name="who" value={who} />
        <div className="grid grid-cols-2 gap-1.5">
          {WHO_OPTIONS.map((w) => (
            <button
              key={w.id}
              type="button"
              onClick={() => setWho(w.id)}
              className={cn(
                "flex items-center gap-2 rounded-xl border px-2.5 py-2 text-left text-[12.5px] font-semibold transition",
                who === w.id
                  ? w.side === "KELIN"
                    ? "border-rose/40 bg-rose-50 text-rose"
                    : "border-brand/40 bg-brand-50 text-brand"
                  : "border-line text-ink-2 hover:border-faint/60",
              )}
            >
              <span className={cn("size-2 shrink-0 rounded-full", w.side === "KELIN" ? "bg-rose" : "bg-brand")} />
              <span className="leading-tight">{w.label}</span>
            </button>
          ))}
        </div>
        <p className="mt-1.5 text-[12px] text-muted">
          Siz <b>{side === "KELIN" ? "kelin" : "kuyov"} tomoni</b>ga qo‘shilasiz. Ikkinchi tomonni keyin “Oila” bo‘limidan taklif qilasiz.
        </p>
      </div>

      <Field label="To‘y sanasi" hint="Hali aniq bo‘lmasa, keyin kiritasiz">
        <DatePicker name="weddingDate" value="" minToday />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Mehmonlar soni">
          <Input name="guestCount" type="number" min={1} defaultValue={300} className="tnum" />
        </Field>
        <Field label="Tomoningiz byudjeti">
          <Input
            name="budget"
            inputMode="numeric"
            placeholder="250 000 000"
            value={budget}
            onChange={(e) => setBudget(e.target.value ? formatNumber(parseNumber(e.target.value)) : "")}
            className="tnum"
          />
        </Field>
      </div>
      {state?.error && <p className="text-[13px] font-medium text-rose">{state.error}</p>}
      <Button type="submit" disabled={pending} className="mt-1 w-full">
        {pending ? <Loader2 className="animate-spin" /> : <Sparkles />}
        To‘yni yaratish
      </Button>
    </form>
  );
}
