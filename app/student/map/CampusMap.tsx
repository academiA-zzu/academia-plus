"use client";

import { useEffect, useRef, useState } from "react";
import "leaflet/dist/leaflet.css";

type Building = {
  id: string;
  name: string;
  kind: string;
  lat: number;
  lng: number;
};

/**
 * The campus map shows only the student's own university. Live location is
 * opt-in and stays in the browser: the blue dot is drawn locally and is never
 * written to the database, because a movement history is not needed for
 * finding a classroom.
 */
export function CampusMap({
  buildings,
  center,
}: {
  buildings: Building[];
  center: [number, number];
}) {
  const ref = useRef<HTMLDivElement>(null);
  const mapRef = useRef<import("leaflet").Map | null>(null);
  const markerRef = useRef<import("leaflet").Layer | null>(null);
  const [status, setStatus] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function init() {
      const L = await import("leaflet");
      if (cancelled || !ref.current || mapRef.current) return;

      const map = L.map(ref.current).setView(center, 16);
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "&copy; OpenStreetMap contributors",
        maxZoom: 19,
      }).addTo(map);

      for (const b of buildings) {
        L.marker([b.lat, b.lng])
          .addTo(map)
          .bindPopup(`<strong>${b.name}</strong><br/>${b.kind}`);
      }

      mapRef.current = map;
      setTimeout(() => map.invalidateSize(), 200);
    }

    init().catch(() =>
      setStatus("Map tiles could not be loaded on this network."),
    );
    return () => {
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, [buildings, center]);

  function locate() {
    if (!("geolocation" in navigator)) {
      setStatus("This browser cannot read your location.");
      return;
    }
    setStatus("Finding your location…");
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const L = await import("leaflet");
        const map = mapRef.current;
        if (!map) return;
        const latlng: [number, number] = [
          position.coords.latitude,
          position.coords.longitude,
        ];
        if (markerRef.current) markerRef.current.remove();
        markerRef.current = L.circleMarker(latlng, {
          radius: 8,
          color: "#0b4a8f",
          fillColor: "#0b4a8f",
          fillOpacity: 0.8,
        }).addTo(map);
        map.setView(latlng, 17);
        setStatus(
          `Your location (±${Math.round(position.coords.accuracy)} m). Shown only on this device.`,
        );
      },
      () => setStatus("Location permission was denied or unavailable."),
      { enableHighAccuracy: true, timeout: 12000 },
    );
  }

  return (
    <div>
      <div
        ref={ref}
        className="h-[420px] w-full rounded-xl border border-slate-200"
      />
      <div className="mt-3 flex items-center gap-3">
        <button
          type="button"
          onClick={locate}
          className="rounded-lg bg-[#0b4a8f] px-4 py-2 text-sm font-medium text-white"
        >
          Show my location
        </button>
        <p className="text-xs text-slate-500">{status}</p>
      </div>
    </div>
  );
}
