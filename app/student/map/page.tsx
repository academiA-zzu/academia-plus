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

      <p className="mt-3 text-[11px] leading-relaxed text-[#8a94a3]">
        {t(
          "Building positions come from OpenStreetMap, so each pin sits on the real footprint. The tiles underneath keep their original place labels; the English names are drawn by AcademiA+.",
        )}
      </p>

      {isZzu ? (
        <details className="mt-4 rounded-xl border border-[#e5e7eb] bg-white px-4 py-3">
          <summary className="cursor-pointer text-[12.5px] font-medium text-[#334155]">
            {t("Saved map — works offline")}
            <span className="ml-2 font-normal text-[#8a94a3]">
              OpenStreetMap
            </span>
          </summary>
          <div className="mt-3 overflow-hidden rounded-lg border border-[#e5e7eb]">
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
          <p className="mt-2 text-[11px] leading-relaxed text-[#8a94a3]">
            {t(
              "Zhengzhou University main campus, saved locally so the map still opens when a tile server is unreachable. Map data © OpenStreetMap contributors.",
            )}
          </p>
        </details>
      ) : null}
    </StudentShell>
  );
}
