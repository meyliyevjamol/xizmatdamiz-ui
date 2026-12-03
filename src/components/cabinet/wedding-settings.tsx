"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, LogOut, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { deleteWedding, leaveWedding, updateWedding } from "@/app/actions/wedding";
import { RegionDistrict } from "@/components/ui/region-select";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { DatePicker } from "@/components/ui/date-picker";
import { formatNumber, parseNumber, toDateInput } from "@/lib/utils";

type Initial = { groomName: string; brideName: string; weddingDate: string | null; guestCount: number; budget: number; region: string | null; district: string | null };

export function WeddingSettings({
  id,
  initial,
  canEditInfo,
  canEditBudget,
  canDelete,
  canLeave,
  sideLabel,
}: {
  id: string;
  initial: Initial;
  canEditInfo: boolean;
  canEditBudget: boolean;
  canDelete: boolean;
  canLeave: boolean;
  sideLabel: string;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [v, setV] = useState({
    groomName: initial.groomName,
    brideName: initial.brideName,
    weddingDate: toDateInput(initial.weddingDate),
    guestCount: String(initial.guestCount),
    budget: initial.budget ? formatNumber(initial.budget) : "",
    region: initial.region ?? "",
    district: initial.district ?? "",
  });

  const save = () =>
    start(async () => {
      try {
        await updateWedding(id, {
          ...(canEditInfo
            ? { groomName: v.groomName, brideName: v.brideName, weddingDate: v.weddingDate || null, guestCount: Number(v.guestCount) || 0, region: v.region || null, district: v.district || null }
            : {}),
          ...(canEditBudget ? { budget: parseNumber(v.budget) } : {}),
        });
        toast.success("Saqlandi");
        router.refresh();
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "Xatolik");
      }
    });

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Kuyov ismi">
          <Input value={v.groomName} disabled={!canEditInfo} onChange={(e) => setV({ ...v, groomName: e.target.value })} />
        </Field>
        <Field label="Kelin ismi">
          <Input value={v.brideName} disabled={!canEditInfo} onChange={(e) => setV({ ...v, brideName: e.target.value })} />
        </Field>
        <Field label="To‘y sanasi">
          {canEditInfo ? (
            <DatePicker value={v.weddingDate} onChange={(d) => setV({ ...v, weddingDate: d })} />
          ) : (
            <Input value={v.weddingDate} disabled />
          )}
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Mehmonlar">
            <Input type="number" min={0} disabled={!canEditInfo} value={v.guestCount} onChange={(e) => setV({ ...v, guestCount: e.target.value })} className="tnum" />
          </Field>
          <Field label={`Byudjet (${sideLabel})`}>
            <Input
              inputMode="numeric"
              disabled={!canEditBudget}
              value={v.budget}
              onChange={(e) => setV({ ...v, budget: e.target.value ? formatNumber(parseNumber(e.target.value)) : "" })}
              className="tnum"
              placeholder="0"
            />
          </Field>
        </div>
      </div>
      {canEditInfo && <RegionDistrict big={false} region={v.region} district={v.district} onChange={(x) => setV({ ...v, ...x })} />}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line-2 pt-4">
        {canDelete ? (
          <Button
            variant="danger"
            size="sm"
            type="button"
            onClick={() => {
              if (confirm("To‘y va unga tegishli barcha ma’lumotlar o‘chiriladi. Davom etasizmi?")) start(() => deleteWedding(id));
            }}
          >
            <Trash2 /> To‘yni o‘chirish
          </Button>
        ) : canLeave ? (
          <Button
            variant="danger"
            size="sm"
            type="button"
            onClick={() => {
              if (confirm("Bu to‘ydan chiqib ketasizmi?")) start(() => leaveWedding(id));
            }}
          >
            <LogOut /> To‘ydan chiqish
          </Button>
        ) : (
          <span />
        )}
        {(canEditInfo || canEditBudget) && (
          <Button onClick={save} disabled={pending}>
            {pending && <Loader2 className="animate-spin" />} Saqlash
          </Button>
        )}
      </div>
    </div>
  );
}
