import { requireRole } from "@/lib/auth";
import Image from "next/image";
import { StudentShell } from "@/components/StudentShell";
import { CampusMap } from "./CampusMap";
import { ZZU_MAP_CENTER, ZZU_UNIVERSITY } from "@/lib/zzu-data";
import { zzuCampusPlaces, type CampusPlace } from "@/lib/zzu-campus";
import { getLocale } from "@/lib/locale";
import { translate } from "@/lib/i18n";

const KINDS = ["teaching", "dining", "sport", "landmark", "service"] as const;

function asKind(value: string): CampusPlace["kind"] {
  return (KINDS as readonly string[]).includes(value)
    ? (value as CampusPlace["kind"])
    : "teaching";
}

export default async function MapPage() {
  const { supabase, profile } = await requireRole("student");
  const locale = await getLocale();
  const t = (source: string, vars?: Record<string, string | number>) =>
    translate(locale, source, vars);

  const { data: buildings } = await supabase
    .from("campus_buildings")
    .select("id, name, kind, lat, lng")
    .eq("university", profile.university ?? "");

  const isZzu = profile.university === ZZU_UNIVERSITY;

  // The bundled OpenStreetMap directory is the base. Rows someone later adds
  // to campus_buildings win on a name clash, so the database stays the place
  // where new campus data is corrected.
  const bundled: CampusPlace[] = isZzu ? zzuCampusPlaces : [];
  const fromDb: CampusPlace[] = (buildings ?? []).map((row) => ({
    id: `db-${row.id}`,
    name: row.name,
    nameZh: "",
    kind: asKind(row.kind ?? ""),
    lat: row.lat,
    lng: row.lng,
    source: "campus_buildings",
  }));
  const dbNames = new Set(fromDb.map((place) => place.name));
  const places = [...fromDb, ...bundled.filter((p) => !dbNames.has(p.name))];
  const placed = places.filter((p) => p.lat !== null && p.lng !== null);

  const center: [number, number] = placed.length
    ? [placed[0].lat as number, placed[0].lng as number]
    : isZzu
      ? ZZU_MAP_CENTER
      : [34.7466, 113.6254]; // Zhengzhou city centre for other universities

  return (
    <StudentShell
      profile={profile}
      current="/student/map"
      title={t("Campus map")}
      subtitle={t(
        "Find your way around {university}. Walking and e-bike directions, and your position on your device only.",
        { university: profile.university ?? t("University") },
      )}
    >
      <CampusMap
        places={places}
        center={center}
        university={profile.university ?? t("University")}
      />

      <p className="mt-4 flex items-start gap-2.5 rounded-2xl border border-[#e3e8f1] bg-white/75 px-4 py-3 text-[11px] leading-relaxed text-[#526077] shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
        <span
          aria-hidden
          className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[#dbeafe] bg-[#eff6ff] text-[10px] font-bold text-[#1d4ed8]"
        >
          i
        </span>
        <span>
          {t(
            "Building positions come from OpenStreetMap, so each pin sits on the real footprint. The tiles underneath keep their original place labels; the English names are drawn by AcademiA+.",
          )}
        </span>
      </p>

      {isZzu ? (
        <details className="group mt-4 overflow-hidden rounded-2xl border border-[#e3e8f1] bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04),0_14px_34px_-28px_rgba(15,23,42,0.3)]">
          <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3.5 text-[12.5px] font-semibold text-[#0f172a] transition hover:bg-[#f8fafc] sm:px-5 [&::-webkit-details-marker]:hidden">
            <span
              aria-hidden
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[#dbeafe] bg-[#eff6ff] text-[#1d4ed8]"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                className="h-4 w-4"
              >
                <path
                  d="M4 7.5 9 5l6 2.5L20 5v11.5L15 19l-6-2.5L4 19V7.5Z"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path d="M9 5v11.5M15 7.5V19" strokeLinecap="round" />
              </svg>
            </span>
            <span className="min-w-0 flex-1">
              <span className="block">{t("Saved map — works offline")}</span>
              <span className="mt-0.5 block text-[10.5px] font-normal text-[#64748b]">
                OpenStreetMap
              </span>
            </span>
            <svg
              aria-hidden
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.9"
              className="h-4 w-4 shrink-0 text-[#94a3b8] transition group-open:rotate-180"
            >
              <path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </summary>
          <div className="border-t border-[#eef2f7] px-4 pb-4 pt-4 sm:px-5 sm:pb-5">
            <div className="overflow-hidden rounded-xl border border-[#e3e8f1] bg-[#f8fafc]">
              <Image
                src="/universities/zzu-map.webp"
                alt={t(
                  "Zhengzhou University main campus map, OpenStreetMap contributors",
                )}
                width={1200}
                height={784}
                className="w-full"
              />
            </div>
            <p className="mt-2.5 text-[11px] leading-relaxed text-[#64748b]">
              {t(
                "Zhengzhou University main campus, saved locally so the map still opens when a tile server is unreachable. Map data © OpenStreetMap contributors.",
              )}
            </p>
          </div>
        </details>
      ) : null}
    </StudentShell>
  );
}
