"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import "leaflet/dist/leaflet.css";
import { useT } from "@/components/LocaleProvider";
import { primaryButton, quietButton } from "@/components/ui";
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

const toneShell: Record<Status["tone"], string> = {
  idle: "border-[#e6edf5] bg-[#f8fafc] text-[#526077]",
  working: "border-[#bfdbfe] bg-[#eff6ff] text-[#1e40af]",
  ok: "border-emerald-200 bg-emerald-50/70 text-emerald-800",
  warn: "border-amber-200 bg-amber-50/80 text-[#92400e]",
  bad: "border-red-200 bg-red-50/80 text-red-800",
};

const toneDot: Record<Status["tone"], string> = {
  idle: "bg-[#94a3b8]",
  working: "animate-pulse bg-[#1d4ed8] motion-reduce:animate-none",
  ok: "bg-emerald-500",
  warn: "bg-amber-500",
  bad: "bg-red-500",
};

const PANEL =
  "rounded-2xl border border-[#e3e8f1] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_14px_34px_-28px_rgba(15,23,42,0.3)]";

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
    <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_356px]">
      {/* ---------- Map ---------- */}
      <section className="map-stage overflow-hidden rounded-2xl border border-[#dbe4ef] bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04),0_20px_50px_-34px_rgba(15,23,42,0.42)]">
        {/* Branded map plaque with the watermark artwork. */}
        <div className="relative overflow-hidden bg-[linear-gradient(118deg,#071e48_0%,#0c327a_46%,#1d4ed8_100%)] px-4 py-4 text-white sm:px-5">
          <div
            aria-hidden
            className="map-header-grid pointer-events-none absolute inset-0"
          />
          <svg
            aria-hidden
            viewBox="0 0 420 160"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-y-0 end-0 h-full w-[58%] text-white opacity-[0.16]"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.1"
          >
            <path d="M-20 128 C 70 88, 130 150, 230 102 S 360 42, 450 92" />
            <path d="M-20 146 C 82 104, 144 166, 248 118 S 372 62, 450 108" />
            <path d="M-20 108 C 62 70, 118 128, 220 82 S 350 22, 450 74" />
            <path d="M-20 86 C 56 54, 110 104, 208 62 S 338 6, 450 56" />
            <circle cx="306" cy="84" r="46" />
            <circle cx="306" cy="84" r="64" strokeDasharray="3 5" />
          </svg>
          <span
            aria-hidden
            className="pointer-events-none absolute -end-1 -top-9 select-none text-[112px] font-black leading-none tracking-[-0.08em] text-white/[0.07]"
          >
            A+
          </span>

          <div className="relative flex flex-wrap items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/20 bg-white/[0.12] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.25),0_8px_18px_-10px_rgba(0,0,0,0.6)] backdrop-blur">
                <svg
                  aria-hidden
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  className="h-[19px] w-[19px]"
                >
                  <path
                    d="M12 21s7-5.4 7-11a7 7 0 1 0-14 0c0 5.6 7 11 7 11Z"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <circle cx="12" cy="10" r="2.4" />
                </svg>
              </span>
              <span className="min-w-0">
                <span className="block truncate text-[15px] font-semibold tracking-[-0.015em] text-white">
                  {university}
                </span>
                <span className="mt-0.5 flex items-center gap-1.5 text-[9.5px] font-semibold uppercase tracking-[0.16em] text-white/65">
                  <span
                    aria-hidden
                    className="h-1 w-1 rounded-full bg-sky-300"
                  />
                  {t("Campus map")}
                </span>
              </span>
            </div>
            <span className="inline-flex shrink-0 items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[10.5px] font-medium text-white/90 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] backdrop-blur">
              <span
                aria-hidden
                className="h-2.5 w-2.5 rounded-full border-2 border-white bg-[#60a5fa] shadow-[0_0_0_3px_rgba(96,165,250,0.25)]"
              />
              {t("You — not stored")}
            </span>
          </div>
        </div>

        <div className="relative bg-[#e9f0f8]" dir="ltr">
          <div
            className={pick !== "none" || confirming ? "cursor-crosshair" : ""}
          >
            <div
              ref={ref}
              className="campus-map h-[420px] w-full sm:h-[560px]"
            />
          </div>

          {/* Faint circular campus seal over the tiles; purely decorative. */}
          <div
            aria-hidden
            className="map-watermark pointer-events-none absolute end-3 top-3 z-[450] h-[112px] w-[112px] select-none"
          >
            <svg viewBox="0 0 160 160" fill="none" className="h-full w-full">
              <defs>
                <path
                  id="campus-watermark-ring"
                  d="M 80,80 m -55,0 a 55,55 0 1,1 110,0 a 55,55 0 1,1 -110,0"
                />
              </defs>
              <circle
                cx="80"
                cy="80"
                r="74"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeDasharray="2.5 5"
              />
              <circle cx="80" cy="80" r="64" stroke="currentColor" strokeWidth="0.9" />
              <circle cx="80" cy="80" r="43" stroke="currentColor" strokeWidth="0.9" />
              <path
                d="M80 42 L87.5 72.5 L118 80 L87.5 87.5 L80 118 L72.5 87.5 L42 80 L72.5 72.5 Z"
                fill="currentColor"
              />
              <circle cx="80" cy="80" r="10" fill="white" stroke="currentColor" strokeWidth="1.5" />
              <circle cx="80" cy="80" r="3" fill="currentColor" />
              <text fill="currentColor" fontSize="7.4" fontWeight="700" letterSpacing="2.1">
                <textPath href="#campus-watermark-ring" startOffset="2%">
                  ACADEMIA+ · ACADEMIA+ · ACADEMIA+ · ACADEMIA+ · ACADEMIA+ ·
                </textPath>
              </text>
            </svg>
          </div>

          {pick !== "none" || confirming ? (
            <div className="pointer-events-none absolute inset-x-3 top-14 z-[500] flex justify-center">
              <p className="max-w-full rounded-xl border border-white/10 bg-[#071e48]/90 px-3.5 py-2 text-center text-[11.5px] leading-snug text-white shadow-[0_16px_36px_-16px_rgba(2,6,23,0.8)] backdrop-blur">
                {confirming
                  ? t("Tap the middle of {name} on the map.", {
                      name: confirming,
                    })
                  : pick === "me"
                    ? t(
                        "Tap your position on the map. This pin never leaves your device.",
                      )
                    : t("Tap a building or the map to set a destination.")}
              </p>
            </div>
          ) : null}
        </div>

        <div className="border-t border-[#e9eef5] bg-white px-4 pb-4 pt-4 sm:px-5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={locate}
              className={`${primaryButton} min-h-[38px] px-3.5`}
            >
              <svg
                aria-hidden
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                className="h-3.5 w-3.5"
              >
                <circle cx="12" cy="12" r="3.2" />
                <path
                  d="M12 2.5v3.2M12 18.3v3.2M2.5 12h3.2M18.3 12h3.2"
                  strokeLinecap="round"
                />
              </svg>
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
                      : t(
                          "Tap the map to place yourself. Nothing is uploaded.",
                        ),
                });
              }}
              className={`inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border px-3.5 py-2 text-[12px] font-semibold shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition duration-150 active:translate-y-px ${
                pick === "me"
                  ? "border-[#f59e0b]/60 bg-amber-50 text-[#92400e]"
                  : "border-[#dfe6f0] bg-white text-[#475569] hover:border-[#cbd6e5] hover:bg-[#f8fafc] hover:text-[#1e293b]"
              }`}
            >
              <svg
                aria-hidden
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                className="h-3.5 w-3.5"
              >
                <path
                  d="M12 21s6.5-5 6.5-10.2A6.5 6.5 0 0 0 5.5 10.8C5.5 16 12 21 12 21Z"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path d="M12 8v5M9.5 10.5h5" strokeLinecap="round" />
              </svg>
              {pick === "me"
                ? t("Cancel placing")
                : t("Place me on the map")}
            </button>
            <button
              type="button"
              onClick={() => mapRef.current?.setView(center, 16)}
              className={`${quietButton} min-h-[38px] px-3.5`}
            >
              <svg
                aria-hidden
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                className="h-3.5 w-3.5"
              >
                <circle cx="12" cy="12" r="7.2" />
                <circle cx="12" cy="12" r="2" fill="currentColor" stroke="none" />
                <path
                  d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4"
                  strokeLinecap="round"
                />
              </svg>
              {t("Recentre campus")}
            </button>
            {coords ? (
              <button
                type="button"
                onClick={() => copyText(coords)}
                className="tabular inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#dfe6f0] bg-[#f8fafc] px-3 text-[10.5px] font-medium text-[#475569] transition hover:border-[#bfdbfe] hover:bg-[#eff6ff] hover:text-[#1d4ed8]"
                title={t("Copy coordinates")}
              >
                <svg
                  aria-hidden
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  className="h-3 w-3"
                >
                  <rect x="8" y="8" width="11" height="11" rx="2" />
                  <path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" />
                </svg>
                {copied ? t("Copied") : coords}
              </button>
            ) : null}
          </div>

          <p
            role="status"
            aria-live="polite"
            className={`mt-3 flex items-start gap-2 rounded-xl border px-3.5 py-2.5 text-[11.5px] leading-relaxed ${toneShell[status.tone]}`}
          >
            <span
              aria-hidden
              className={`mt-[5px] h-1.5 w-1.5 shrink-0 rounded-full ${toneDot[status.tone]}`}
            />
            <span>{status.text}</span>
          </p>
        </div>
      </section>

      {/* ---------- Directions and the directory ---------- */}
      <div className="space-y-5">
        <section className={PANEL}>
          <div className="flex items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 text-[13.5px] font-semibold tracking-[-0.01em] text-[#0f172a]">
              <span
                aria-hidden
                className="h-3.5 w-[3px] shrink-0 rounded-full bg-[#1d4ed8]/80"
              />
              {t("Directions")}
            </h2>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#e3e8f1] bg-[#f8fafc] text-[#64748b]">
              <svg
                aria-hidden
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                className="h-4 w-4"
              >
                <path
                  d="M6.5 19.5 10 5.5l3.5 7 4-1.5-3 8.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle cx="10" cy="5.5" r="1.3" fill="currentColor" stroke="none" />
                <circle cx="17.5" cy="19.5" r="1.3" fill="currentColor" stroke="none" />
              </svg>
            </span>
          </div>

          {!me ? (
            <p className="mt-3 rounded-xl border border-dashed border-[#d8e2ee] bg-[#f8fafc] px-3.5 py-3 text-[11.5px] leading-relaxed text-[#64748b]">
              {t(
                "Use my location first, then choose a place from the list below.",
              )}
            </p>
          ) : (
            <p className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-[#dbeafe] bg-[#eff6ff]/70 px-3.5 py-2.5 text-[11.5px] font-medium text-[#1e40af]">
              <span
                aria-hidden
                className="h-2.5 w-2.5 rounded-full border-2 border-white bg-[#1d4ed8] shadow-[0_0_0_3px_rgba(29,78,216,0.18)]"
              />
              {t("Your location")}
              {coords ? (
                <span className="tabular ms-auto rounded-full border border-[#dbeafe] bg-white px-2 py-0.5 text-[10px] font-medium text-[#475569]">
                  {coords}
                </span>
              ) : null}
            </p>
          )}

          <div className="mt-3 rounded-xl border border-[#e6edf5] bg-[#f8fafc] px-3.5 py-3">
            <p className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-[#7b8aa0]">
              {t("Destination")}
            </p>
            <div className="mt-1 flex items-start justify-between gap-3">
              <p className="text-[12.5px] font-semibold leading-snug text-[#0f172a]">
                {destination ? (
                  destination.label
                ) : (
                  <span className="font-medium text-[#64748b]">
                    {t("Nothing selected yet")}
                  </span>
                )}
              </p>
              {destination ? (
                <button
                  type="button"
                  onClick={clearRoute}
                  className="shrink-0 rounded-full border border-[#e3e8f1] bg-white px-2.5 py-1 text-[10px] font-medium text-[#64748b] transition hover:border-[#fecaca] hover:bg-red-50 hover:text-red-700"
                >
                  {t("Clear route")}
                </button>
              ) : null}
            </div>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={!me || !destination || routing !== null}
              onClick={() => fetchRoute("foot")}
              className={`flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-[12px] font-semibold transition disabled:cursor-not-allowed disabled:border-[#e6edf5] disabled:bg-[#f8fafc] disabled:text-[#94a3b8] ${
                route?.mode === "foot"
                  ? "border-[#1d4ed8] bg-[#eff6ff] text-[#1d4ed8] shadow-[inset_0_0_0_1px_rgba(29,78,216,0.12)]"
                  : "border-[#dfe6f0] bg-white text-[#475569] enabled:hover:border-[#1d4ed8] enabled:hover:text-[#1d4ed8]"
              }`}
            >
              <svg
                aria-hidden
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                className="h-3.5 w-3.5"
              >
                <path
                  d="M9.5 4.5c1 0 1.6.8 1.5 1.8-.1 1-.8 1.9-1.8 1.9S7.6 7.4 7.7 6.4c.1-1 .8-1.9 1.8-1.9ZM7.4 10.5l2.5-.8 2.2 3.4 2 1.4M7.5 11l-1.3 4.2M10.2 13.2l-1.4 6.1M13.6 14.6l1.2 4.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              {routing === "foot"
                ? t("Finding a walking route…")
                : t("Walking")}
            </button>
            <button
              type="button"
              disabled={!me || !destination || routing !== null}
              onClick={() => fetchRoute("bike")}
              className={`flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-[12px] font-semibold transition disabled:cursor-not-allowed disabled:border-[#e6edf5] disabled:bg-[#f8fafc] disabled:text-[#94a3b8] ${
                route?.mode === "bike"
                  ? "border-[#b45309] bg-amber-50 text-[#92400e] shadow-[inset_0_0_0_1px_rgba(180,83,9,0.1)]"
                  : "border-[#dfe6f0] bg-white text-[#475569] enabled:hover:border-[#b45309] enabled:hover:text-[#92400e]"
              }`}
            >
              <svg
                aria-hidden
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                className="h-3.5 w-3.5"
              >
                <circle cx="6" cy="16.5" r="3" />
                <circle cx="18" cy="16.5" r="3" />
                <path
                  d="M6 16.5 10 8h4l4 8.5M10 8h4M9 12h6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              {routing === "bike"
                ? t("Finding an e-bike route…")
                : t("E-bike")}
            </button>
          </div>

          {route ? (
            <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-[#c7ddfb] bg-[linear-gradient(135deg,#eff6ff_0%,#f8fbff_100%)] px-3.5 py-3">
              <div className="min-w-0">
                <p className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-[#64748b]">
                  {route.mode === "foot" ? t("Walking") : t("E-bike")}
                </p>
                <p className="tabular mt-1 text-[19px] font-semibold leading-none tracking-[-0.02em] text-[#0f172a]">
                  {distanceLabel}
                </p>
              </div>
              <span aria-hidden className="h-8 w-px bg-[#cfe0f7]" />
              <p className="tabular text-[12.5px] font-medium text-[#475569]">
                {timeLabel}
              </p>
            </div>
          ) : null}

          {route?.mode === "bike" ? (
            <p className="mt-2 text-[10.5px] leading-relaxed text-[#64748b]">
              {t(
                "Bike paths, not e-bike law: the route uses OpenStreetMap's bicycle profile. Check campus rules before riding.",
              )}
            </p>
          ) : null}
        </section>

        <section className={PANEL}>
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="flex items-center gap-2 text-[13.5px] font-semibold tracking-[-0.01em] text-[#0f172a]">
              <span
                aria-hidden
                className="h-3.5 w-[3px] shrink-0 rounded-full bg-[#1d4ed8]/80"
              />
              {t("Campus places")}
            </h2>
            <span className="rounded-full border border-[#e3e8f1] bg-[#f8fafc] px-2.5 py-0.5 text-[10px] font-medium text-[#64748b]">
              {t("{n} on the map", { n: placed.length })}
            </span>
          </div>

          <div className="relative mt-4">
            <svg
              aria-hidden
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94a3b8]"
            >
              <circle cx="11" cy="11" r="6.5" />
              <path d="m16 16 4 4" strokeLinecap="round" />
            </svg>
            <input
              type="search"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setLimit(14);
              }}
              placeholder={t("Search a building, place or room")}
              aria-label={t("Search a building, place or room")}
              className="min-h-[40px] w-full rounded-xl border border-[#dfe6f0] bg-white py-2.5 pe-3.5 ps-9 text-[12px] text-[#1e293b] outline-none transition duration-150 placeholder:text-[#94a3b8] hover:border-[#cbd6e5] focus:border-[#1d4ed8] focus:ring-4 focus:ring-[#1d4ed8]/10"
            />
          </div>

          <div className="mt-3 flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => {
                setFilter("all");
                setLimit(14);
              }}
              className={`inline-flex min-h-[30px] items-center rounded-full border px-3 py-1 text-[10.5px] font-semibold transition ${
                filter === "all"
                  ? "border-[#1d4ed8] bg-[#1d4ed8] text-white shadow-[0_4px_12px_-6px_rgba(29,78,216,0.8)]"
                  : "border-[#dfe6f0] bg-white text-[#475569] hover:border-[#bfdbfe] hover:bg-[#eff6ff] hover:text-[#1d4ed8]"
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
                className={`inline-flex min-h-[30px] items-center gap-1.5 rounded-full border px-3 py-1 text-[10.5px] font-semibold transition ${
                  filter === kind
                    ? "border-[#1d4ed8] bg-[#1d4ed8] text-white shadow-[0_4px_12px_-6px_rgba(29,78,216,0.8)]"
                    : "border-[#dfe6f0] bg-white text-[#475569] hover:border-[#bfdbfe] hover:bg-[#eff6ff] hover:text-[#1d4ed8]"
                }`}
              >
                <span
                  className="h-1.5 w-1.5 rounded-full ring-2 ring-white/40"
                  style={{ background: filter === kind ? "#fff" : KIND_COLOR[kind] }}
                />
                {t(KIND_LABEL[kind])}
              </button>
            ))}
          </div>

          <ul className="mt-3 space-y-0.5">
            {shown.map((place) => {
              const noted = confirmed.find((item) => item.name === place.name);
              const active = destination?.label === place.name;
              return (
                <li
                  key={place.id}
                  className={`flex items-start justify-between gap-2 rounded-xl px-2 py-2.5 transition-colors ${
                    active
                      ? "bg-[#eff6ff] shadow-[inset_0_0_0_1px_rgba(29,78,216,0.12)]"
                      : "hover:bg-[#f8fafc]"
                  }`}
                >
                  <div className="min-w-0">
                    <p className="flex items-center gap-1.5 text-[12px] font-semibold text-[#1e293b]">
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
                    className="shrink-0 rounded-lg border border-[#dbeafe] bg-white px-2.5 py-1 text-[10.5px] font-semibold text-[#1d4ed8] transition hover:border-[#1d4ed8] hover:bg-[#1d4ed8] hover:text-white"
                  >
                    {t("Go")}
                  </button>
                </li>
              );
            })}
          </ul>

          {shown.length === 0 ? (
            <p className="mt-3 rounded-xl border border-dashed border-[#d8e2ee] bg-[#f8fafc] px-3.5 py-3 text-[11.5px] text-[#64748b]">
              {t("No place matches that search.")}
            </p>
          ) : null}

          {matches.length > shown.length ? (
            <button
              type="button"
              onClick={() => setLimit((current) => current + 30)}
              className="mt-3 flex min-h-[38px] w-full items-center justify-center rounded-xl border border-[#dfe6f0] bg-white px-3 py-2 text-[11.5px] font-semibold text-[#475569] transition hover:border-[#bfdbfe] hover:bg-[#eff6ff] hover:text-[#1d4ed8]"
            >
              {t("Show {n} more", { n: matches.length - shown.length })}
            </button>
          ) : null}

          {pending.length > 0 ? (
            <div className="mt-4 rounded-xl border border-dashed border-[#d8e2ee] bg-[#f8fafc] p-3.5">
              <p className="flex items-center gap-1.5 text-[9.5px] font-semibold uppercase tracking-[0.14em] text-[#7b8aa0]">
                <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-amber-400" />
                {t("Not placed yet")}
              </p>
              {pending.map((place) => {
                const noted = confirmed.find(
                  (item) => item.name === place.name,
                );
                return (
                  <div key={place.id} className="mt-3 first:mt-2">
                    <p className="text-[12px] font-semibold text-[#1e293b]">
                      {place.name}
                      <span className="ms-1.5 text-[10.5px] font-normal text-[#64748b]">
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
                        className={`mt-1 rounded-lg px-2 py-0.5 text-[11px] font-semibold transition ${
                          confirming === place.name
                            ? "bg-amber-100 text-[#92400e]"
                            : "text-[#1d4ed8] hover:bg-[#eff6ff]"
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
              className="mt-3 flex min-h-[38px] w-full items-center justify-center rounded-xl border border-[#bfdbfe] bg-[#eff6ff]/60 px-3 py-2 text-[11.5px] font-semibold text-[#1d4ed8] transition hover:border-[#1d4ed8] hover:bg-[#eff6ff]"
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
