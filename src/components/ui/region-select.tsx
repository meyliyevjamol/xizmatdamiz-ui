"use client";

import { REGIONS } from "@/lib/wedding-data";
import { districtsOf } from "@/lib/districts";
import { Field, Select } from "./field";
import { cn } from "@/lib/utils";

/** Viloyat + tuman: the district list follows the chosen region. */
export function RegionDistrict({
  region,
  district,
  onChange,
  className,
  big = true,
  regionLabel = "Viloyat",
  districtLabel = "Tuman / shahar",
}: {
  region: string | null | undefined;
  district: string | null | undefined;
  onChange: (v: { region: string; district: string }) => void;
  className?: string;
  big?: boolean;
  regionLabel?: string;
  districtLabel?: string;
}) {
  const list = districtsOf(region);
  const cls = big ? "h-12 text-[16px]" : undefined;
  return (
    <div className={cn("grid grid-cols-2 gap-3", className)}>
      <Field label={regionLabel}>
        <Select value={region ?? ""} onChange={(e) => onChange({ region: e.target.value, district: "" })} className={cls}>
          <option value="">Tanlang</option>
          {REGIONS.map((r) => (
            <option key={r} value={r}>{r}</option>
          ))}
        </Select>
      </Field>
      <Field label={districtLabel}>
        <Select value={district ?? ""} onChange={(e) => onChange({ region: region ?? "", district: e.target.value })} disabled={!list.length} className={cls}>
          <option value="">{list.length ? "Tanlang" : "Avval viloyat"}</option>
          {list.map((d) => (
            <option key={d} value={d}>{d}</option>
          ))}
        </Select>
      </Field>
    </div>
  );
}
