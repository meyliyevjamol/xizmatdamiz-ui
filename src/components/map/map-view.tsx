"use client";

import { Map } from "./map";

/** Read-only map usable from server components. */
export function MapView({ lat, lng }: { lat: number; lng: number }) {
  return <Map lat={lat} lng={lng} interactive={false} zoom={15} />;
}
