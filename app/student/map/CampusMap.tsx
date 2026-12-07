"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import "leaflet/dist/leaflet.css";
import { useT } from "@/components/LocaleProvider";
import type { CampusPlace, CampusPlaceKind } from "@/lib/zzu-campus";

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

type Confirmed = { name: string; lat: number; lng: number };

const KIND_COLOR: Record<CampusPlaceKind, string> = {
  teaching: "#1d4ed8",
  dining: "#b45309",
  sport: "#0f766e",
  landmark: "#7c3aed",
  service: "#475569",
};

const KINDS: CampusPlaceKind[] = [
  "teaching",
  "dining",
  "sport",
  "landmark",
  "service",
];

const KIND_LABEL: Record<CampusPlaceKind, string> = {
  teaching: "Teaching",
  dining: "Dining",
  sport: "Sports",
  landmark: "Landmarks",
  service: "Services",
};

const toneClass: Record<Status["tone"], string> = {
  idle: "text-[#64748b]",
  working: "text-[#1d4ed8]",
  ok: "text-emerald-700",
  warn: "text-[#92400e]",
  bad: "text-red-700",
};

const CONFIRM_KEY = "academia_confirmed_buildings";

/**
 * The campus map shows only the student's own university.
 *
 * Coordinates for the campus places come from OpenStreetMap's own building
 * data (see lib/zzu-campus.ts), so every pin sits on the real footprint. Live
 * location is opt-in and stays in the browser: the blue dot is drawn locally
 * and is never written to the database, because a movement history is not
 * needed to walk to a classroom.
 *
 * English names are drawn by us as a label layer, since the tile graphics keep
 * the labels that exist in OpenStreetMap's data. Labels appear from zoom 17 in
 * so the map does not turn into a wall of text, and the categories can be
 * filtered.
 *
 * Directions come from the public OSRM routers: a foot profile for walking and
 * a bicycle profile for an e-bike. No key, no account, no stored trip.
 */
export function CampusMap({
  places,
  center,
  university,
}: {
  places: CampusPlace[];
  center: [number, number];
  university: string;
}) {
  const t = useT();
  const ref = useRef<HTMLDivElement>(null);
  const leaflet = useRef<typeof import("leaflet") | null>(null);
  const mapRef = useRef<import("leaflet").Map | null>(null);
  const markerRefs = useRef<Map<string, import("leaflet").Marker>>(new Map());
  const meRef = useRef<import("leaflet").CircleMarker | null>(null);
  const haloRef = useRef<import("leaflet").Marker | null>(null);
  const accuracyRef = useRef<import("leaflet").Circle | null>(null);
  const destRef = useRef<import("leaflet").CircleMarker | null>(null);
  const routeRef = useRef<import("leaflet").GeoJSON | null>(null);
  const pickRef = useRef<"none" | "me" | "destination">("none");
  const confirmRef = useRef<string | null>(null);
  const filterRef = useRef<"all" | CampusPlaceKind>("all");
  const declutterRef = useRef<() => void>(() => {});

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
  const [filter, setFilter] = useState<"all" | CampusPlaceKind>("all");
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(14);
  const [zoom, setZoom] = useState(16);
  const [ready, setReady] = useState(false);
  const [confirming, setConfirming] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState<Confirmed[]>([]);

  const placeMap = useMemo(
    () => new Map(places.map((place) => [place.id, place])),
    [places],
  );

  useEffect(() => {
    pickRef.current = pick;
  }, [pick]);

  useEffect(() => {
    confirmRef.current = confirming;
  }, [confirming]);

  useEffect(() => {
    filterRef.current = filter;
  }, [filter]);

  // Confirmed positions are a local verification note, never a server write.
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(CONFIRM_KEY);
      if (raw) setConfirmed(JSON.parse(raw) as Confirmed[]);
    } catch {
      // Private browsing can refuse storage; the tool still works in memory.
    }
  }, []);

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

      // The university's own name is shown as a chip on the map frame rather
      // than as a pin: the campus centroid is not a destination, and a label
      // there collided with the teaching buildings around it.

      for (const place of places) {
        if (place.lat === null || place.lng === null) continue;
        const color = KIND_COLOR[place.kind];
        const marker = L.marker([place.lat, place.lng], {
          icon: L.divIcon({
            className: "",
            html: `<span style="display:block;width:10px;height:10px;border-radius:9999px;background:${color};border:2px solid #fff;box-shadow:0 1px 3px rgba(15,23,42,0.45)"></span>`,
            iconSize: [10, 10],
            iconAnchor: [5, 5],
          }),
          title: place.name,
        })
          .addTo(map)
          .on("click", () => {
            chooseDestination({
              lat: place.lat as number,
              lng: place.lng as number,
              label: place.name,
            });
          });

        markerRefs.current.set(place.id, marker);
      }

      map.on("zoomend", () => setZoom(map.getZoom()));
      map.on("moveend", () => {
        window.requestAnimationFrame(() => declutterRef.current());
      });

      map.on("click", (event) => {
        const verifying = confirmRef.current;
        if (verifying) {
          const entry = {
            name: verifying,
            lat: event.latlng.lat,
            lng: event.latlng.lng,
          };
          setConfirmed((previous) => {
            const next = [
              ...previous.filter((item) => item.name !== verifying),
              entry,
            ];
            try {
              window.localStorage.setItem(CONFIRM_KEY, JSON.stringify(next));
            } catch {
              // Keep it in memory if storage is unavailable.
            }
            return next;
          });
          setConfirming(null);
          drawDestination({
            lat: entry.lat,
            lng: entry.lng,
            label: verifying,
          });
          setStatus({
            tone: "ok",
            text: t("Position noted for {name}. Copy it when you are ready.", {
              name: verifying,
            }),
          });
          return;
        }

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
      setReady(true);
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
      markerRefs.current.clear();
      meRef.current = null;
      haloRef.current = null;
      accuracyRef.current = null;
      destRef.current = null;
      routeRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [center]);

  // Category filter: hide the markers that are filtered out.
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    for (const [id, marker] of markerRefs.current) {
      const place = placeMap.get(id);
      const visible = filter === "all" || place?.kind === filter;
      if (visible) {
        if (!map.hasLayer(marker)) marker.addTo(map);
      } else if (map.hasLayer(marker)) {
        marker.remove();
      }
    }
  }, [filter, placeMap]);

  /**
   * Labels, and when to show them.
   *
   * A permanent label on every pin at the default zoom buried the core
   * teaching area under its own text, so labels follow what the reader is
   * looking at: landmarks, canteens, gyms and services by default; teaching
   * buildings once they are the chosen category or match a search; everything
   * when the map is zoomed in to 18. Directions alternate side to side so
   * neighbouring buildings do not stack their names on each other.
   */
  useEffect(() => {
    const search = query.trim().toLowerCase();
    for (const [id, marker] of markerRefs.current) {
      const place = placeMap.get(id);
      if (!place) continue;

      const hidden = filter !== "all" && place.kind !== filter;
      const categoryChosen = filter !== "all" && place.kind === filter;
      const matchesSearch =
        search.length > 0 &&
        (place.name.toLowerCase().includes(search) ||
          place.nameZh.includes(search) ||
          (place.rooms ?? []).some((room) =>
            room.toLowerCase().includes(search),
          ));

      const show =
        !hidden &&
        (zoom >= 18 ||
          (zoom >= 16 && place.kind !== "teaching") ||
          categoryChosen ||
          matchesSearch);

      if (show) {
        if (!marker.getTooltip()) {
          marker.bindTooltip(place.name, {
            permanent: true,
            direction: "auto",
            offset: [0, 0],
            className: "campus-label",
          });
        }
      } else if (marker.getTooltip()) {
        marker.unbindTooltip();
      }
    }

    // Two buildings can still be close enough for their names to collide.
    // Declutter after the browser has laid the labels out: the more
    // distinctive place keeps its name, the crowded one waits for a zoom in.
    const frame = window.requestAnimationFrame(() => declutterRef.current());
    return () => window.cancelAnimationFrame(frame);
  }, [zoom, filter, query, placeMap, ready]);

  /**
   * Hide the labels that overlap a label already drawn. Reading order is by
   * how distinctive the place is, not by list position, so a landmark never
   * loses its name to a teaching building beside it.
   */
  function declutter() {
    const rank = (kind: CampusPlaceKind) =>
      kind === "landmark"
        ? 0
        : kind === "sport"
          ? 1
          : kind === "dining"
            ? 2
            : kind === "service"
              ? 3
              : 4;

    const entries = [...markerRefs.current.entries()]
      .map(([id, marker]) => ({
        marker,
        place: placeMap.get(id),
        tip: marker.getTooltip(),
      }))
      .filter((entry) => entry.place && entry.tip)
      .sort((a, b) => rank(a.place!.kind) - rank(b.place!.kind));

    const boxes: DOMRect[] = [];
    for (const entry of entries) {
      const element = entry.tip?.getElement();
      if (!element) continue;
      element.style.visibility = "";
      const box = element.getBoundingClientRect();
      if (box.width === 0 || box.height === 0) continue;
      const clash = boxes.some(
        (other) =>
          !(
            box.right < other.left ||
            box.left > other.right ||
            box.bottom < other.top ||
            box.top > other.bottom
          ),
      );
      if (clash) element.style.visibility = "hidden";
      else boxes.push(box);
    }
  }

  useEffect(() => {
    declutterRef.current = declutter;
  });

  function drawMe(lat: number, lng: number, accuracy: number | null) {
    const L = leaflet.current;
    const map = mapRef.current;
    if (!L || !map) return;

    meRef.current?.remove();
    haloRef.current?.remove();
    accuracyRef.current?.remove();

    const dot = L.divIcon({
      className: "",
      html: '<span style="display:block;width:16px;height:16px;border-radius:9999px;background:#1d4ed8;border:3px solid #fff;box-shadow:0 0 0 6px rgba(29,78,216,0.18),0 2px 6px rgba(15,23,42,0.3)"></span>',
      iconSize: [16, 16],
      iconAnchor: [8, 8],
    });

    meRef.current = L.circleMarker([lat, lng], {
      radius: 8,
      color: "#fff",
      weight: 3,
      fillColor: "#1d4ed8",
      fillOpacity: 1,
    })
      .addTo(map)
      .bindPopup(t("You — not stored"));

    haloRef.current = L.marker([lat, lng], {
      icon: dot,
      interactive: false,
    }).addTo(map);

    if (accuracy && accuracy > 0) {
      accuracyRef.current = L.circle([lat, lng], {
        radius: accuracy,
        color: "#1d4ed8",
        weight: 1,
        opacity: 0.35,
        fillColor: "#1d4ed8",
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
      fillColor: "#b45309",
      fillOpacity: 1,
    })
      .addTo(map)
      .bindPopup(point.label);
    map.setView([point.lat, point.lng], Math.max(map.getZoom(), 17));
  }

  function chooseDestination(point: Point) {
    setDestination(point);
    setRoute(null);
    routeRef.current?.remove();
    routeRef.current = null;
    destRef.current?.remove();
    destRef.current = null;
    drawDestination(point);
    setStatus({
      tone: "idle",
      text: me
        ? t("Destination set. Choose walking or e-bike.")
        : t("Use my location first, then choose where you are going."),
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
        routes?: { distance: number; duration: number; geometry: unknown }[];
      };
      const best = data.routes?.[0];
      if (!best) throw new Error("empty");

      const L = leaflet.current;
      if (!L) throw new Error("leaflet");

      routeRef.current?.remove();
      routeRef.current = L.geoJSON(best.geometry as never, {
        style: {
          color: mode === "foot" ? "#1d4ed8" : "#b45309",
          weight: 5,
          opacity: 0.85,
          lineCap: "round",
        },
      }).addTo(map);

      map.fitBounds(routeRef.current.getBounds(), { padding: [40, 40] });
      setRoute({ mode, distance: best.distance, duration: best.duration });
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

  async function copyText(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard can be blocked; the values are visible on screen anyway.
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

  const search = query.trim().toLowerCase();
  const placed = places.filter(
    (place) => place.lat !== null && place.lng !== null,
  );
  const pending = places.filter((place) => {
    if (place.lat !== null && place.lng !== null) return false;
    if (filter !== "all" && place.kind !== filter) return false;
    if (!search) return true;
    return (
      place.name.toLowerCase().includes(search) ||
      place.nameZh.includes(search) ||
      (place.rooms ?? []).some((room) => room.toLowerCase().includes(search))
    );
  });

  const matches = placed.filter((place) => {
    if (filter !== "all" && place.kind !== filter) return false;
    if (!search) return true;
    return (
      place.name.toLowerCase().includes(search) ||
      place.nameZh.includes(search) ||
      (place.rooms ?? []).some((room) => room.toLowerCase().includes(search))
    );
  });
  const shown = matches.slice(0, limit);

  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
      {/* ---------- Map ---------- */}
      <section className="overflow-hidden rounded-xl border border-[#e5e7eb] bg-white">
        <div className="relative" dir="ltr">
          <div
            className={pick !== "none" || confirming ? "cursor-crosshair" : ""}
          >
            <div ref={ref} className="h-[420px] w-full sm:h-[560px]" />
          </div>

          {pick !== "none" || confirming ? (
            <div className="pointer-events-none absolute inset-x-3 top-14 z-[500] rounded-lg bg-[#0f172a]/90 px-3 py-2 text-[11.5px] text-white shadow-lg">
              {confirming
                ? t("Tap the middle of {name} on the map.", {
                    name: confirming,
                  })
                : pick === "me"
                  ? t(
                      "Tap your position on the map. This pin never leaves your device.",
                    )
                  : t("Tap a building or the map to set a destination.")}
            </div>
          ) : null}

          <div className="pointer-events-none absolute left-16 top-3 z-[500] rounded-md border border-[#e5e7eb] bg-white/95 px-2.5 py-1.5 text-[11px] font-medium text-[#334155] shadow-sm">
            {university}
          </div>

          <div className="absolute right-3 top-3 z-[500] flex items-center gap-2 rounded-md border border-[#e5e7eb] bg-white/95 px-2.5 py-1.5 text-[10.5px] text-[#475569] shadow-sm">
            <span className="h-2.5 w-2.5 rounded-full border-2 border-white bg-[#1d4ed8] shadow-[0_0_0_3px_rgba(29,78,216,0.18)]" />
            {t("You — not stored")}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-[#eef0f3] px-4 py-3">
          <button
            type="button"
            onClick={locate}
            className="rounded-lg bg-[#1d4ed8] px-3.5 py-2 text-[12px] font-medium text-white transition hover:bg-[#1e40af]"
          >
            {t("Use my location")}
          </button>
          <button
            type="button"
            onClick={() => {
              const next = pick === "me" ? "none" : "me";
              setPick(next);
              setConfirming(null);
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
                ? "border-[#b45309] bg-amber-50 text-[#92400e]"
                : "border-[#e5e7eb] text-[#475569] hover:bg-[#f5f7fa]"
            }`}
          >
            {pick === "me" ? t("Cancel placing") : t("Place me on the map")}
          </button>
          <button
            type="button"
            onClick={() => mapRef.current?.setView(center, 16)}
            className="rounded-lg border border-[#e5e7eb] px-3 py-2 text-[12px] text-[#475569] transition hover:bg-[#f5f7fa]"
          >
            {t("Recentre campus")}
          </button>
          {coords ? (
            <button
              type="button"
              onClick={() => copyText(coords)}
              className="tabular text-[10.5px] text-[#64748b] underline decoration-dotted underline-offset-2 transition hover:text-[#1d4ed8]"
              title={t("Copy coordinates")}
            >
              {copied ? t("Copied") : coords}
            </button>
          ) : null}
        </div>

        <p
          className={`px-4 pb-3.5 text-[11.5px] leading-relaxed ${toneClass[status.tone]}`}
        >
          {status.text}
        </p>
      </section>

      {/* ---------- Directions and the directory ---------- */}
      <div className="space-y-4">
        <section className="rounded-xl border border-[#e5e7eb] bg-white p-4">
          <h2 className="text-[13px] font-semibold text-[#1e293b]">
            {t("Directions")}
          </h2>

          {!me ? (
            <p className="mt-2 text-[11.5px] leading-relaxed text-[#64748b]">
              {t(
                "Use my location first, then choose a place from the list below.",
              )}
            </p>
          ) : (
            <p className="mt-2 flex items-center gap-2 text-[11.5px] text-[#475569]">
              <span className="h-2 w-2 rounded-full bg-[#1d4ed8]" />
              {t("Your location")}
              {coords ? (
                <span className="tabular text-[10px] text-[#64748b]">
                  {coords}
                </span>
              ) : null}
            </p>
          )}

          <div className="mt-3 rounded-lg border border-[#eef0f3] px-3 py-2.5">
            <p className="text-[10px] font-medium uppercase tracking-[0.1em] text-[#64748b]">
              {t("Destination")}
            </p>
            <p className="mt-0.5 text-[12.5px] font-medium text-[#1e293b]">
              {destination ? destination.label : t("Nothing selected yet")}
            </p>
            {destination ? (
              <button
                type="button"
                onClick={clearRoute}
                className="mt-1 text-[11px] text-[#64748b] underline decoration-[#d5dae1] underline-offset-2 hover:text-[#1d4ed8]"
              >
                {t("Clear route")}
              </button>
            ) : null}
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={!me || !destination || routing !== null}
              onClick={() => fetchRoute("foot")}
              className={`rounded-lg border px-3 py-2 text-[12px] font-medium transition disabled:cursor-not-allowed disabled:border-[#e5e7eb] disabled:bg-white disabled:text-[#64748b] ${
                route?.mode === "foot"
                  ? "border-[#1d4ed8] bg-[#eff6ff] text-[#1d4ed8]"
                  : "border-[#e5e7eb] text-[#475569] enabled:hover:border-[#1d4ed8] enabled:hover:text-[#1d4ed8]"
              }`}
            >
              {routing === "foot"
                ? t("Finding a walking route…")
                : t("Walking")}
            </button>
            <button
              type="button"
              disabled={!me || !destination || routing !== null}
              onClick={() => fetchRoute("bike")}
              className={`rounded-lg border px-3 py-2 text-[12px] font-medium transition disabled:cursor-not-allowed disabled:border-[#e5e7eb] disabled:bg-white disabled:text-[#64748b] ${
                route?.mode === "bike"
                  ? "border-[#b45309] bg-amber-50 text-[#92400e]"
                  : "border-[#e5e7eb] text-[#475569] enabled:hover:border-[#b45309] enabled:hover:text-[#92400e]"
              }`}
            >
              {routing === "bike" ? t("Finding an e-bike route…") : t("E-bike")}
            </button>
          </div>

          {route ? (
            <p className="mt-3 text-[15px] font-semibold text-[#0f172a]">
              {distanceLabel}
              <span className="mx-1.5 font-normal text-[#64748b]">·</span>
              <span className="text-[12px] font-medium text-[#475569]">
                {timeLabel}
              </span>
            </p>
          ) : null}

          {route?.mode === "bike" ? (
            <p className="mt-1.5 text-[10.5px] leading-relaxed text-[#64748b]">
              {t(
                "Bike paths, not e-bike law: the route uses OpenStreetMap's bicycle profile. Check campus rules before riding.",
              )}
            </p>
          ) : null}
        </section>

        <section className="rounded-xl border border-[#e5e7eb] bg-white p-4">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="text-[13px] font-semibold text-[#1e293b]">
              {t("Campus places")}
            </h2>
            <span className="text-[10.5px] text-[#64748b]">
              {t("{n} on the map", { n: placed.length })}
            </span>
          </div>

          <input
            type="search"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setLimit(14);
            }}
            placeholder={t("Search a building, place or room")}
            className="mt-3 w-full rounded-lg border border-[#e5e7eb] bg-white px-2.5 py-2 text-[12px] text-[#1e293b] placeholder:text-[#64748b]"
          />

          <div className="mt-2.5 flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => {
                setFilter("all");
                setLimit(14);
              }}
              className={`rounded-full border px-2.5 py-1 text-[10.5px] font-medium transition ${
                filter === "all"
                  ? "border-[#0f172a] bg-[#0f172a] text-white"
                  : "border-[#e5e7eb] text-[#475569] hover:bg-[#f5f7fa]"
              }`}
            >
              {t("All")}
            </button>
            {KINDS.map((kind) => (
              <button
                key={kind}
                type="button"
                onClick={() => {
                  setFilter(kind);
                  setLimit(14);
                }}
                className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10.5px] font-medium transition ${
                  filter === kind
                    ? "border-[#0f172a] bg-[#0f172a] text-white"
                    : "border-[#e5e7eb] text-[#475569] hover:bg-[#f5f7fa]"
                }`}
              >
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ background: KIND_COLOR[kind] }}
                />
                {t(KIND_LABEL[kind])}
              </button>
            ))}
          </div>

          <ul className="mt-3 divide-y divide-[#f1f5f9]">
            {shown.map((place) => {
              const noted = confirmed.find((item) => item.name === place.name);
              const active = destination?.label === place.name;
              return (
                <li
                  key={place.id}
                  className={`flex items-start justify-between gap-2 px-0.5 py-2 ${
                    active ? "bg-[#eff6ff]" : ""
                  }`}
                >
                  <div className="min-w-0">
                    <p className="flex items-center gap-1.5 text-[12px] font-medium text-[#1e293b]">
                      <span
                        className="h-1.5 w-1.5 shrink-0 rounded-full"
                        style={{ background: KIND_COLOR[place.kind] }}
                      />
                      <span className="truncate">{place.name}</span>
                    </p>
                    <p className="mt-0.5 text-[10.5px] leading-relaxed text-[#64748b]">
                      {[place.nameZh, (place.rooms ?? []).join(" · ")]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                    {noted ? (
                      <p className="tabular mt-0.5 text-[10px] text-emerald-700">
                        {noted.lat.toFixed(5)}, {noted.lng.toFixed(5)}
                      </p>
                    ) : null}
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      chooseDestination({
                        lat: place.lat as number,
                        lng: place.lng as number,
                        label: place.name,
                      })
                    }
                    className="shrink-0 rounded-md px-1.5 py-0.5 text-[10.5px] font-medium text-[#1d4ed8] transition hover:bg-[#eff6ff]"
                  >
                    {t("Go")}
                  </button>
                </li>
              );
            })}
          </ul>

          {shown.length === 0 ? (
            <p className="mt-3 text-[11.5px] text-[#64748b]">
              {t("No place matches that search.")}
            </p>
          ) : null}

          {matches.length > shown.length ? (
            <button
              type="button"
              onClick={() => setLimit((current) => current + 30)}
              className="mt-2 w-full rounded-lg border border-[#e5e7eb] px-3 py-2 text-[11.5px] font-medium text-[#475569] transition hover:bg-[#f5f7fa]"
            >
              {t("Show {n} more", { n: matches.length - shown.length })}
            </button>
          ) : null}

          {pending.length > 0 ? (
            <div className="mt-3 border-t border-[#eef0f3] pt-3">
              <p className="text-[10px] font-medium uppercase tracking-[0.1em] text-[#64748b]">
                {t("Not placed yet")}
              </p>
              {pending.map((place) => {
                const noted = confirmed.find(
                  (item) => item.name === place.name,
                );
                return (
                  <div key={place.id} className="mt-2">
                    <p className="text-[12px] font-medium text-[#1e293b]">
                      {place.name}
                      <span className="ml-1.5 text-[10.5px] font-normal text-[#64748b]">
                        {place.nameZh}
                      </span>
                    </p>
                    <p className="mt-0.5 text-[10.5px] text-[#64748b]">
                      {(place.rooms ?? []).join(" · ")}
                    </p>
                    {noted ? (
                      <div className="mt-1 flex flex-wrap items-center gap-2">
                        <span className="tabular text-[10.5px] text-emerald-700">
                          {noted.lat.toFixed(5)}, {noted.lng.toFixed(5)}
                        </span>
                        <a
                          href={`https://www.openstreetmap.org/?mlat=${noted.lat}&mlon=${noted.lng}#map=19/${noted.lat}/${noted.lng}`}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[10.5px] font-medium text-[#1d4ed8] hover:underline"
                        >
                          {t("Check on OpenStreetMap")}
                        </a>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setConfirming(place.name);
                          setPick("none");
                        }}
                        className={`mt-1 text-[11px] font-medium ${
                          confirming === place.name
                            ? "text-[#92400e]"
                            : "text-[#1d4ed8] hover:underline"
                        }`}
                      >
                        {confirming === place.name
                          ? t("Tap the map now…")
                          : t("Set its position")}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          ) : null}

          {confirmed.length > 0 ? (
            <button
              type="button"
              onClick={() =>
                copyText(
                  confirmed
                    .map(
                      (item) =>
                        `${item.name}: ${item.lat.toFixed(6)}, ${item.lng.toFixed(6)}`,
                    )
                    .join("\n"),
                )
              }
              className="mt-3 w-full rounded-lg border border-[#e5e7eb] px-3 py-2 text-[11.5px] font-medium text-[#1d4ed8] transition hover:bg-[#eff6ff]"
            >
              {copied
                ? t("Copied")
                : t("Copy {n} confirmed positions", { n: confirmed.length })}
            </button>
          ) : null}
        </section>
      </div>
    </div>
  );
}
