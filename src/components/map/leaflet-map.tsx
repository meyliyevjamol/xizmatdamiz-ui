"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect } from "react";
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from "react-leaflet";

const pin = L.divIcon({
  className: "",
  // colours come from the design tokens (globals.css), so the pin follows the brand
  html: `<svg width="34" height="44" viewBox="0 0 34 44" xmlns="http://www.w3.org/2000/svg" style="filter:drop-shadow(0 3px 5px rgb(13 17 16 / .28))">
    <path d="M17 43c0 0 15-14.6 15-26A15 15 0 0 0 2 17c0 11.4 15 26 15 26z" style="fill:var(--color-brand);stroke:var(--color-surface)" stroke-width="2"/>
    <circle cx="17" cy="17" r="5.5" style="fill:var(--color-surface)"/></svg>`,
  iconSize: [34, 44],
  iconAnchor: [17, 43],
});

const TASHKENT: [number, number] = [41.3111, 69.2797];

function ClickHandler({ onPick }: { onPick?: (lat: number, lng: number) => void }) {
  useMapEvents({
    click(e) {
      onPick?.(Number(e.latlng.lat.toFixed(6)), Number(e.latlng.lng.toFixed(6)));
    },
  });
  return null;
}

function Recenter({ lat, lng }: { lat: number | null; lng: number | null }) {
  const map = useMap();
  useEffect(() => {
    if (lat !== null && lng !== null) map.setView([lat, lng], Math.max(map.getZoom(), 15), { animate: true });
  }, [lat, lng, map]);
  return null;
}

export default function LeafletMap({
  lat,
  lng,
  onPick,
  interactive = true,
  zoom = 15,
}: {
  lat: number | null;
  lng: number | null;
  onPick?: (lat: number, lng: number) => void;
  interactive?: boolean;
  zoom?: number;
}) {
  const has = lat !== null && lng !== null;
  return (
    <MapContainer
      center={has ? [lat!, lng!] : TASHKENT}
      zoom={has ? zoom : 11}
      scrollWheelZoom={interactive}
      dragging={interactive}
      zoomControl={interactive}
      doubleClickZoom={interactive}
      touchZoom={interactive}
      attributionControl
      // `isolate` keeps Leaflet’s own z-indexes (up to 1000) inside the map, below menus and sticky bars
      className="isolate"
      style={{ width: "100%", height: "100%", cursor: onPick ? "crosshair" : undefined }}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {has && (
        <Marker
          position={[lat!, lng!]}
          icon={pin}
          draggable={!!onPick}
          eventHandlers={{
            dragend: (e) => {
              const p = (e.target as L.Marker).getLatLng();
              onPick?.(Number(p.lat.toFixed(6)), Number(p.lng.toFixed(6)));
            },
          }}
        />
      )}
      {onPick && <ClickHandler onPick={onPick} />}
      <Recenter lat={lat} lng={lng} />
    </MapContainer>
  );
}
