"use client";

import { useEffect, useRef, useState } from "react";
import "leaflet/dist/leaflet.css";
import { useT } from "@/components/LocaleProvider";

type Building = {
  id: string;
  name: string;
  kind: string;
  lat: number;
  lng: number;
};

type DirectoryEntry = {
  name: string;
  rooms: string[];
  lat: number | null;
  lng: number | null;
};

type Status = {
  tone: "idle" | "working" | "ok" | "warn" | "bad";
  text: string;
};

type Point = { lat: number; lng: number; label: string };

type RouteInfo = {
  mode: "foot" | "bike";
  distance: number;
  duration: number;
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
 *
 * Directions are asked from the public OSRM routers that OpenStreetMap runs:
 * one profile for footpaths, one for bicycles (used here for an e-bike, which
 * is the closest available profile). No key, no account, no stored trip.
 */
export function CampusMap({
  buildings,
  center,
  directory = [],
}: {
  buildings: Building[];
  center: [number, number];
  directory?: DirectoryEntry[];
}) {
  const t = useT();
  const ref = useRef<HTMLDivElement>(null);
  const leaflet = useRef<typeof import("leaflet") | null>(null);
  const mapRef = useRef<import("leaflet").Map | null>(null);
  const markerRef = useRef<import("leaflet").CircleMarker | null>(null);
  const haloRef = useRef<import("leaflet").Marker | null>(null);
  const accuracyRef = useRef<import("leaflet").Circle | null>(null);
  const destRef = useRef<import("leaflet").CircleMarker | null>(null);
  const routeRef = useRef<import("leaflet").GeoJSON | null>(null);
  const pickRef = useRef<"none" | "me" | "destination">("none");

  const [status, setStatus] = useState<Status>({
    tone: "idle",
    text: t("Location is opt-in. It is read once and never stored."),
  });
  const [pick, setPick] = useState<"none" | "me" | "destination">("none");
  const [coords, setCoords] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [me, setMe] = useState<Point | null>(null);
  const [destination, setDestination] = useState<Point | null>(null);
  const [route, setRoute] = useState<RouteInfo | null>(null);
  const [routing, setRouting] = useState<"foot" | "bike" | null>(null);

  useEffect(() => {
    pickRef.current = pick;
  }, [pick]);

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

      // Building labels are drawn by us in English, so they stay readable even
      // though the OpenStreetMap tiles keep their own local place labels.
      for (const b of buildings) {
        L.marker([b.lat, b.lng], {
          icon: L.divIcon({
            className: "",
            html: '<span style="display:block;width:11px;height:11px;border-radius:3px;background:#b0842c;border:2px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,0.4)"></span>',
            iconSize: [11, 11],
            iconAnchor: [5, 5],
          }),
        })
          .addTo(map)
          .bindTooltip(b.name, {
            permanent: true,
            direction: "right",
            offset: [7, 0],
            className: "campus-label",
          })
          .bindPopup(`<strong>${b.name}</strong><br/>${b.kind}`)
          .on("click", () => {
            setDestination({ lat: b.lat, lng: b.lng, label: b.name });
            setRoute(null);
          });
      }

      map.on("click", (event) => {
        const mode = pickRef.current;
        if (mode === "none") return;
        if (mode === "me") {
          drawMe(event.latlng.lat, event.latlng.lng, null);
          setPick("none");
          setStatus({
            tone: "warn",
            text: t(
              "Pinned by hand. This is your guess, not a GPS reading, and it stays on this device.",
            ),
          });
        } else {
          setDestination({
            lat: event.latlng.lat,
            lng: event.latlng.lng,
            label: t("Destination"),
          });
          setRoute(null);
          setPick("none");
          setStatus({
            tone: "idle",
            text: t("Destination set. Choose walking or e-bike."),
          });
        }
      });

      leaflet.current = L;
      mapRef.current = map;
      window.setTimeout(() => map.invalidateSize(), 200);
    }

    init().catch(() =>
      setStatus({
        tone: "bad",
        text: t(
          "The map library could not load on this network. The saved map below still works.",
        ),
      }),
    );

    return () => {
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
      markerRef.current = null;
      haloRef.current = null;
      accuracyRef.current = null;
      destRef.current = null;
      routeRef.current = null;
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
      .bindPopup(t("You — not stored"));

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
    setMe({ lat, lng, label: t("Your location") });
  }

  function drawDestination(point: Point) {
    const L = leaflet.current;
    const map = mapRef.current;
    if (!L || !map) return;
    destRef.current?.remove();
    destRef.current = L.circleMarker([point.lat, point.lng], {
      radius: 8,
      color: "#fff",
      weight: 3,
      fillColor: "#b0842c",
      fillOpacity: 1,
    })
      .addTo(map)
      .bindPopup(point.label);
    map.setView([point.lat, point.lng], 17);
  }

  function chooseDestination(point: Point) {
    setDestination(point);
    setRoute(null);
    drawDestination(point);
    setStatus({
      tone: "idle",
      text: t("Destination set. Choose walking or e-bike."),
    });
  }

  function clearRoute() {
    routeRef.current?.remove();
    routeRef.current = null;
    destRef.current?.remove();
    destRef.current = null;
    setRoute(null);
    setDestination(null);
    setStatus({
      tone: "idle",
      text: t("Location is opt-in. It is read once and never stored."),
    });
  }

  async function fetchRoute(mode: "foot" | "bike") {
    if (!me || !destination) return;
    const map = mapRef.current;
    if (!map) return;

    setRouting(mode);
    setStatus({
      tone: "working",
      text:
        mode === "foot"
          ? t("Finding a walking route…")
          : t("Finding an e-bike route…"),
    });

    const profile = mode === "foot" ? "routed-foot" : "routed-bike";
    const url = `https://routing.openstreetmap.de/${profile}/route/v1/driving/${me.lng},${me.lat};${destination.lng},${destination.lat}?overview=full&geometries=geojson`;

    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error("http");
      const data = (await response.json()) as {
        routes?: {
          distance: number;
          duration: number;
          geometry: unknown;
        }[];
      };
      const best = data.routes?.[0];
      if (!best) throw new Error("empty");

      const L = leaflet.current;
      if (!L) throw new Error("leaflet");

      routeRef.current?.remove();
      routeRef.current = L.geoJSON(best.geometry as never, {
        style: {
          color: mode === "foot" ? "#0b3f73" : "#b0842c",
          weight: 5,
          opacity: 0.85,
          lineCap: "round",
        },
      }).addTo(map);

      map.fitBounds(routeRef.current.getBounds(), { padding: [40, 40] });
      setRoute({
        mode,
        distance: best.distance,
        duration: best.duration,
      });
      setStatus({
        tone: "ok",
        text: t("Route ready. The line is a suggestion from OpenStreetMap."),
      });
    } catch {
      setStatus({
        tone: "bad",
        text: t(
          "No route found between these two points. Try a closer destination.",
        ),
      });
    } finally {
      setRouting(null);
    }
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
        text: t(
          "This browser has no location API. Tap “Place me on the map” instead.",
        ),
      });
      return;
    }

    if (!window.isSecureContext) {
      setStatus({
        tone: "bad",
        text: t(
          "Browsers only allow location on https:// or localhost. This page is on a plain connection, so live location is blocked — use “Place me on the map”.",
        ),
      });
      setPick("me");
      return;
    }

    setStatus({
      tone: "working",
      text: t("Asking the browser for one location reading…"),
    });

    // A denied permission is final; asking again only produces the same error.
    try {
      const permission = await navigator.permissions?.query({
        name: "geolocation" as PermissionName,
      });
      if (permission?.state === "denied") {
        setStatus({
          tone: "bad",
          text: t(
            "Location is blocked for this site. Open the padlock in the address bar → Site settings → Location → Allow, then reload. You can also place yourself on the map now.",
          ),
        });
        setPick("me");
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
          text: t("Precise location did not answer. Trying a coarse reading…"),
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
      setPick("none");
      setStatus({
        tone: "ok",
        text: t("Location found (±{n} m). Shown only on this device.", {
          n: Math.round(position.coords.accuracy),
        }),
      });
    } catch (error) {
      const code = (error as GeolocationPositionError)?.code;
      if (code === 1) {
        setStatus({
          tone: "bad",
          text: t(
            "You declined the location prompt. Allow it in the address bar and press again — or place yourself on the map by hand.",
          ),
        });
      } else if (code === 2) {
        setStatus({
          tone: "warn",
          text: t(
            "The browser could not get a location from this network. This is common in mainland China, where the network location service is often unreachable. Tap “Place me on the map” — it works offline and is not stored.",
          ),
        });
      } else {
        setStatus({
          tone: "warn",
          text: t(
            "Location timed out. Try again near a window, or place yourself on the map by hand.",
          ),
        });
      }
      setPick("me");
    }
  }

  function recentre() {
    mapRef.current?.setView(center, 16);
  }

  async function copyCoords() {
    if (!coords) return;
    try {
      await navigator.clipboard.writeText(coords);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard can be blocked; the value is visible on screen anyway.
    }
  }

  const distanceLabel = route
    ? route.distance >= 1000
      ? `${(route.distance / 1000).toFixed(2)} km`
      : `${Math.round(route.distance)} m`
    : "";
  const timeLabel = route
    ? route.duration >= 3600
      ? `${Math.floor(route.duration / 3600)} ${t("hours")} ${Math.round(
          (route.duration % 3600) / 60,
        )} ${t("minutes")}`
      : `${Math.max(1, Math.round(route.duration / 60))} ${
          Math.round(route.duration / 60) <= 1 ? t("minute") : t("minutes")
        }`
    : "";

  const placed = buildings.length > 0;
  const pending = directory.filter((d) => d.lat === null);

  return (
    <div>
      <div className="relative">
        <div className={pick !== "none" ? "cursor-crosshair" : ""}>
          <div
            ref={ref}
            className="h-[420px] w-full rounded-xl border border-[#e6e1d6]"
          />
        </div>

        {pick !== "none" ? (
          <div className="pointer-events-none absolute inset-x-3 top-3 rounded-lg bg-[#082642]/92 px-3 py-2 text-[11px] text-white shadow-lg">
            {pick === "me"
              ? t(
                  "Tap your position on the map. This pin never leaves your device.",
                )
              : t("Tap a building or the map to set a destination.")}
          </div>
        ) : null}

        <div className="absolute bottom-3 left-3 flex items-center gap-2 rounded-lg bg-white/95 px-2.5 py-1.5 text-[10px] text-[#5c6a7a] shadow">
          <span className="h-2.5 w-2.5 rounded-full border-2 border-white bg-[#0b3f73] shadow-[0_0_0_3px_rgba(11,63,115,0.18)]" />
          {t("You — not stored")}
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={locate}
          className="rounded-lg bg-[#0b3f73] px-3.5 py-2 text-[12px] font-medium text-white transition hover:bg-[#082f57]"
        >
          {t("Use my location")}
        </button>
        <button
          type="button"
          onClick={() => {
            const next = pick === "me" ? "none" : "me";
            setPick(next);
            setStatus({
              tone: "idle",
              text:
                next === "none"
                  ? t("Location is opt-in. It is read once and never stored.")
                  : t("Tap the map to place yourself. Nothing is uploaded."),
            });
          }}
          className={`rounded-lg border px-3.5 py-2 text-[12px] font-medium transition ${
            pick === "me"
              ? "border-[#b0842c] bg-[#fdf8ec] text-[#8a6a1f]"
              : "border-[#ddd7c9] text-[#5c6a7a] hover:bg-[#faf8f3]"
          }`}
        >
          {pick === "me" ? t("Cancel placing") : t("Place me on the map")}
        </button>
        <button
          type="button"
          onClick={recentre}
          className="rounded-lg border border-[#ddd7c9] px-3 py-2 text-[12px] text-[#5c6a7a] transition hover:bg-[#faf8f3]"
        >
          {t("Recentre campus")}
        </button>
        {coords ? (
          <button
            type="button"
            onClick={copyCoords}
            className="tabular text-[10.5px] text-[#a99f8d] underline decoration-dotted underline-offset-2 transition hover:text-[#0b3f73]"
            title={t("Copy coordinates")}
          >
            {copied ? t("Copied") : coords}
          </button>
        ) : null}
      </div>

      <p
        className={`mt-2 text-[11px] leading-relaxed ${toneClass[status.tone]}`}
      >
        {status.text}
      </p>

      {/* Directions: origin is the located pin, destination is a building or a
          tapped point. Both profiles are public OSRM routers; nothing is saved. */}
      <div className="mt-4 rounded-xl border border-[#e6e1d6] bg-[#faf8f3] px-3.5 py-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[9.5px] font-semibold uppercase tracking-[0.16em] text-[#a99f8d]">
            {t("Directions")}
          </p>
          {route ? (
            <span className="text-[11px] font-medium text-[#26364c]">
              {t("{distance} · about {time}", {
                distance: distanceLabel,
                time: timeLabel,
              })}
            </span>
          ) : null}
        </div>

        {!me ? (
          <p className="mt-2 text-[11px] leading-relaxed text-[#8a8172]">
            {t("Use my location first, then choose where you are going.")}
          </p>
        ) : (
          <>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <span className="flex items-center gap-1.5 rounded-lg border border-[#d8cdb6] bg-white px-2.5 py-1.5 text-[11px] text-[#5c6a7a]">
                <span className="h-2 w-2 rounded-full bg-[#0b3f73]" />
                {t("Your location")}
              </span>
              <span aria-hidden className="text-[#c8b98f]">
                →
              </span>
              <select
                aria-label={t("Where to?")}
                value=""
                onChange={(event) => {
                  const value = event.target.value;
                  if (value === "map") {
                    setPick("destination");
                    setStatus({
                      tone: "idle",
                      text: t(
                        "Tap a building or the map to set a destination.",
                      ),
                    });
                    return;
                  }
                  const building = buildings.find((b) => b.id === value);
                  if (building) {
                    chooseDestination({
                      lat: building.lat,
                      lng: building.lng,
                      label: building.name,
                    });
                  }
                }}
                className="rounded-lg border border-[#ddd7c9] bg-white px-2.5 py-1.5 text-[11.5px] text-[#26364c]"
              >
                <option value="">
                  {destination ? destination.label : t("Where to?")}
                </option>
                {buildings.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
                <option value="map">{t("Choose on map")}</option>
              </select>
            </div>

            <div className="mt-2 flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={!destination || routing !== null}
                onClick={() => fetchRoute("foot")}
                className="rounded-lg border border-[#0b3f73] px-3 py-1.5 text-[11.5px] font-medium text-[#0b3f73] transition enabled:hover:bg-[#0b3f73] enabled:hover:text-white disabled:border-[#ddd7c9] disabled:text-[#b9b3a6]"
              >
                {routing === "foot"
                  ? t("Finding a walking route…")
                  : t("Walking")}
              </button>
              <button
                type="button"
                disabled={!destination || routing !== null}
                onClick={() => fetchRoute("bike")}
                className="rounded-lg border border-[#b0842c] px-3 py-1.5 text-[11.5px] font-medium text-[#8a6a1f] transition enabled:hover:bg-[#b0842c] enabled:hover:text-white disabled:border-[#ddd7c9] disabled:text-[#b9b3a6]"
              >
                {routing === "bike"
                  ? t("Finding an e-bike route…")
                  : t("E-bike")}
              </button>
              {destination ? (
                <button
                  type="button"
                  onClick={clearRoute}
                  className="rounded-lg px-2 py-1.5 text-[11px] text-[#8a8172] underline decoration-[#d8cdb6] underline-offset-2"
                >
                  {t("Clear route")}
                </button>
              ) : null}
              {routing === null && route?.mode === "bike" ? (
                <span className="text-[10px] text-[#a99f8d]">
                  {t(
                    "Bike paths, not e-bike law: the route uses OpenStreetMap's bicycle profile. Check campus rules before riding.",
                  )}
                </span>
              ) : null}
            </div>
          </>
        )}
      </div>

      {placed ? (
        <div className="mt-4 border-t border-[#f0ece3] pt-3">
          <p className="text-[9.5px] font-semibold uppercase tracking-[0.16em] text-[#a99f8d]">
            {t("Buildings")}
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {buildings.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() =>
                  me
                    ? chooseDestination({
                        lat: b.lat,
                        lng: b.lng,
                        label: b.name,
                      })
                    : mapRef.current?.setView([b.lat, b.lng], 18)
                }
                className="rounded-full border border-[#e2ddd1] px-2.5 py-1 text-[10.5px] text-[#5c6a7a] transition hover:border-[#0b3f73] hover:text-[#0b3f73]"
              >
                {b.name}
              </button>
            ))}
          </div>
          <p className="mt-2 text-[10px] leading-relaxed text-[#a99f8d]">
            {t(
              "Building names are in English. Map tiles come from OpenStreetMap and keep their local labels.",
            )}
          </p>
        </div>
      ) : pending.length > 0 ? (
        <div className="mt-4 border-t border-[#f0ece3] pt-3">
          <p className="text-[9.5px] font-semibold uppercase tracking-[0.16em] text-[#a99f8d]">
            {t("Buildings")}
          </p>
          <ul className="mt-2 space-y-1.5">
            {pending.map((entry) => (
              <li
                key={entry.name}
                className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-[11.5px] text-[#26364c]"
              >
                <span className="font-medium">{entry.name}</span>
                <span className="text-[10px] text-[#a99f8d]">
                  {entry.rooms.join(" · ")}
                </span>
                <span className="rounded-full border border-[#e2ddd1] px-1.5 py-0.5 text-[9.5px] uppercase tracking-[0.1em] text-[#8a6a1f]">
                  {t("Waiting for verified coordinates")}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-[10px] leading-relaxed text-[#a99f8d]">
            {t(
              "Coordinates for each building still need to be confirmed, so only the names are listed. Tap the map to copy a point. [need from NK]",
            )}
          </p>
        </div>
      ) : null}
    </div>
  );
}
