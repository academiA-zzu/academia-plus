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

type Status = {
  tone: "idle" | "working" | "ok" | "warn" | "bad";
  text: string;
};

const toneClass: Record<Status["tone"], string> = {
  idle: "text-[#8a8172]",
  working: "text-[#0b3f73]",
  ok: "text-emerald-700",
  warn: "text-[#8a6a1f]",
  bad: "text-red-700",
};

/**
 * The campus map shows only the student's own university. Live location is
 * opt-in and stays in the browser: the blue dot is drawn locally and is never
 * written to the database, because a movement history is not needed to find a
 * classroom.
 *
 * Geolocation is not always available: the page may be served over plain HTTP,
 * the permission may have been denied earlier, or — on many networks in
 * mainland China — the browser's location provider may simply not respond.
 * Each of those cases gets its own honest message and a manual fallback: tap
 * the map to place yourself. Nothing is sent anywhere in that mode either.
 */
export function CampusMap({
  buildings,
  center,
}: {
  buildings: Building[];
  center: [number, number];
}) {
  const ref = useRef<HTMLDivElement>(null);
  const leaflet = useRef<typeof import("leaflet") | null>(null);
  const mapRef = useRef<import("leaflet").Map | null>(null);
  const markerRef = useRef<import("leaflet").CircleMarker | null>(null);
  const haloRef = useRef<import("leaflet").Marker | null>(null);
  const accuracyRef = useRef<import("leaflet").Circle | null>(null);
  const pickingRef = useRef(false);

  const [status, setStatus] = useState<Status>({
    tone: "idle",
    text: "Location is opt-in. It is read once and never stored.",
  });
  const [picking, setPicking] = useState(false);
  const [coords, setCoords] = useState<string | null>(null);

  useEffect(() => {
    pickingRef.current = picking;
  }, [picking]);

  useEffect(() => {
    let cancelled = false;

    async function init() {
      const L = await import("leaflet");
      if (cancelled || !ref.current || mapRef.current) return;

      const map = L.map(ref.current, {
        zoomControl: true,
        attributionControl: true,
      }).setView(center, 16);

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "&copy; OpenStreetMap contributors",
        maxZoom: 19,
      }).addTo(map);

      L.control.scale({ imperial: false }).addTo(map);

      for (const b of buildings) {
        L.marker([b.lat, b.lng])
          .addTo(map)
          .bindPopup(`<strong>${b.name}</strong><br/>${b.kind}`);
      }

      map.on("click", (event) => {
        if (!pickingRef.current) return;
        drawMe(event.latlng.lat, event.latlng.lng, null);
        setPicking(false);
        setStatus({
          tone: "warn",
          text: "Pinned by hand. This is your guess, not a GPS reading, and it stays on this device.",
        });
      });

      leaflet.current = L;
      mapRef.current = map;
      window.setTimeout(() => map.invalidateSize(), 200);
    }

    init().catch(() =>
      setStatus({
        tone: "bad",
        text: "The map library could not load on this network. The saved map below still works.",
      }),
    );

    return () => {
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
      markerRef.current = null;
      haloRef.current = null;
      accuracyRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [center]);

  function drawMe(lat: number, lng: number, accuracy: number | null) {
    const L = leaflet.current;
    const map = mapRef.current;
    if (!L || !map) return;

    markerRef.current?.remove();
    haloRef.current?.remove();
    accuracyRef.current?.remove();

    const dot = L.divIcon({
      className: "",
      html: '<span style="display:block;width:16px;height:16px;border-radius:9999px;background:#0b3f73;border:3px solid #fff;box-shadow:0 0 0 6px rgba(11,63,115,0.18),0 2px 6px rgba(0,0,0,0.35)"></span>',
      iconSize: [16, 16],
      iconAnchor: [8, 8],
    });

    markerRef.current = L.circleMarker([lat, lng], {
      radius: 8,
      color: "#fff",
      weight: 3,
      fillColor: "#0b3f73",
      fillOpacity: 1,
    })
      .addTo(map)
      .bindPopup("You are here (only on this device)");

    // Keep the div icon as a second, larger halo so the dot stays visible on
    // a busy map; the circle marker gives Leaflet an anchor for popups.
    haloRef.current = L.marker([lat, lng], {
      icon: dot,
      interactive: false,
    }).addTo(map);

    if (accuracy && accuracy > 0) {
      accuracyRef.current = L.circle([lat, lng], {
        radius: accuracy,
        color: "#0b3f73",
        weight: 1,
        opacity: 0.35,
        fillColor: "#0b3f73",
        fillOpacity: 0.07,
      }).addTo(map);
    }

    map.setView([lat, lng], 17);
    setCoords(`${lat.toFixed(5)}, ${lng.toFixed(5)}`);
  }

  function readOnce(options: PositionOptions) {
    return new Promise<GeolocationPosition>((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(resolve, reject, options);
    });
  }

  async function locate() {
    if (!("geolocation" in navigator)) {
      setStatus({
        tone: "bad",
        text: "This browser has no location API. Tap “Place me on the map” instead.",
      });
      return;
    }

    if (!window.isSecureContext) {
      setStatus({
        tone: "bad",
        text: "Browsers only allow location on https:// or localhost. This page is on a plain connection, so live location is blocked — use “Place me on the map”.",
      });
      setPicking(true);
      return;
    }

    setStatus({
      tone: "working",
      text: "Asking the browser for one location reading…",
    });

    // A denied permission is final; asking again only produces the same error.
    try {
      const permission = await navigator.permissions?.query({
        name: "geolocation" as PermissionName,
      });
      if (permission?.state === "denied") {
        setStatus({
          tone: "bad",
          text: "Location is blocked for this site. Open the padlock in the address bar → Site settings → Location → Allow, then reload. You can also place yourself on the map now.",
        });
        setPicking(true);
        return;
      }
    } catch {
      // Permission API is optional; fall through to getCurrentPosition.
    }

    try {
      let position: GeolocationPosition;
      try {
        position = await readOnce({
          enableHighAccuracy: true,
          timeout: 12_000,
          maximumAge: 0,
        });
      } catch (firstError) {
        const code = (firstError as GeolocationPositionError)?.code;
        if (code === 1) throw firstError;
        // Timeouts and unavailable providers often succeed with a coarse fix.
        setStatus({
          tone: "working",
          text: "Precise location did not answer. Trying a coarse reading…",
        });
        position = await readOnce({
          enableHighAccuracy: false,
          timeout: 15_000,
          maximumAge: 60_000,
        });
      }

      drawMe(
        position.coords.latitude,
        position.coords.longitude,
        position.coords.accuracy,
      );
      setPicking(false);
      setStatus({
        tone: "ok",
        text: `Location found (±${Math.round(position.coords.accuracy)} m). Shown only on this device.`,
      });
    } catch (error) {
      const code = (error as GeolocationPositionError)?.code;
      if (code === 1) {
        setStatus({
          tone: "bad",
          text: "You declined the location prompt. Allow it in the address bar and press again — or place yourself on the map by hand.",
        });
      } else if (code === 2) {
        setStatus({
          tone: "warn",
          text: "The browser could not get a location from this network. This is common in mainland China, where the network location service is often unreachable. Tap “Place me on the map” — it works offline and is not stored.",
        });
      } else {
        setStatus({
          tone: "warn",
          text: "Location timed out. Try again near a window, or place yourself on the map by hand.",
        });
      }
      setPicking(true);
    }
  }

  function recentre() {
    mapRef.current?.setView(center, 16);
  }

  return (
    <div>
      <div className="relative">
        <div className={picking ? "cursor-crosshair" : ""}>
          <div
            ref={ref}
            className="h-[420px] w-full rounded-xl border border-[#e6e1d6]"
          />
        </div>

        {picking ? (
          <div className="pointer-events-none absolute inset-x-3 top-3 rounded-lg bg-[#082642]/92 px-3 py-2 text-[11px] text-white shadow-lg">
            Tap your position on the map. This pin never leaves your device.
          </div>
        ) : null}

        <div className="absolute bottom-3 left-3 flex items-center gap-2 rounded-lg bg-white/95 px-2.5 py-1.5 text-[10px] text-[#5c6a7a] shadow">
          <span className="h-2.5 w-2.5 rounded-full border-2 border-white bg-[#0b3f73] shadow-[0_0_0_3px_rgba(11,63,115,0.18)]" />
          You — not stored
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={locate}
          className="rounded-lg bg-[#0b3f73] px-3.5 py-2 text-[12px] font-medium text-white transition hover:bg-[#082f57]"
        >
          Use my location
        </button>
        <button
          type="button"
          onClick={() => {
            setPicking((value) => !value);
            setStatus({
              tone: "idle",
              text: picking
                ? "Location is opt-in. It is read once and never stored."
                : "Tap the map to place yourself. Nothing is uploaded.",
            });
          }}
          className={`rounded-lg border px-3.5 py-2 text-[12px] font-medium transition ${
            picking
              ? "border-[#b0842c] bg-[#fdf8ec] text-[#8a6a1f]"
              : "border-[#ddd7c9] text-[#5c6a7a] hover:bg-[#faf8f3]"
          }`}
        >
          {picking ? "Cancel placing" : "Place me on the map"}
        </button>
        <button
          type="button"
          onClick={recentre}
          className="rounded-lg border border-[#ddd7c9] px-3 py-2 text-[12px] text-[#5c6a7a] transition hover:bg-[#faf8f3]"
        >
          Recentre campus
        </button>
        {coords ? (
          <span className="tabular text-[10.5px] text-[#a99f8d]">{coords}</span>
        ) : null}
      </div>

      <p
        className={`mt-2 text-[11px] leading-relaxed ${toneClass[status.tone]}`}
      >
        {status.text}
      </p>

      {buildings.length > 0 ? (
        <div className="mt-4 border-t border-[#f0ece3] pt-3">
          <p className="text-[9.5px] font-semibold uppercase tracking-[0.16em] text-[#a99f8d]">
            Buildings
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {buildings.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => mapRef.current?.setView([b.lat, b.lng], 18)}
                className="rounded-full border border-[#e2ddd1] px-2.5 py-1 text-[10.5px] text-[#5c6a7a] transition hover:border-[#0b3f73] hover:text-[#0b3f73]"
              >
                {b.name}
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
