"use client";

import dynamic from "next/dynamic";

export const Map = dynamic(() => import("./leaflet-map"), {
  ssr: false,
  loading: () => (
    <div className="grid size-full animate-pulse place-items-center bg-line-2 text-[12px] font-medium text-faint">Xarita yuklanmoqda…</div>
  ),
});
