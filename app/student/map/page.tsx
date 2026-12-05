import { requireRole } from "@/lib/auth";
import Image from "next/image";
import { StudentShell } from "@/components/StudentShell";
import { CampusMap } from "./CampusMap";
import {
  ZZU_MAP_CENTER,
  ZZU_UNIVERSITY,
  zzuCampusPlaces,
} from "@/lib/zzu-data";
import { getLocale } from "@/lib/locale";
import { translate } from "@/lib/i18n";

export default async function MapPage() {
  const { supabase, profile } = await requireRole("student");
  const locale = await getLocale();
  const t = (source: string, vars?: Record<string, string | number>) =>
    translate(locale, source, vars);

  const { data: buildings, error } = await supabase
    .from("campus_buildings")
    .select("id, name, kind, lat, lng")
    .eq("university", profile.university ?? "");

  const hasBuildings = !error && (buildings?.length ?? 0) > 0;

  // Bundled campus places are merged with whatever is already in Supabase.
  // Only entries carrying a published coordinate become markers; the rest stay
  // in the directory until NK confirms a position on the map.
  const bundled = profile.university === ZZU_UNIVERSITY ? zzuCampusPlaces : [];
  const knownNames = new Set((buildings ?? []).map((b) => b.name));
  const bundledMarkers = bundled
    .filter((place) => place.lat !== null && !knownNames.has(place.name))
    .map((place) => ({
      id: `bundled-${place.name.toLowerCase().replace(/\s+/g, "-")}`,
      name: place.name,
      kind: place.kind,
      lat: place.lat as number,
      lng: place.lng as number,
    }));
  const markers = [...(buildings ?? []), ...bundledMarkers];
  const directory = bundled.filter((place) => place.lat === null);

  const center: [number, number] = hasBuildings
    ? [buildings![0].lat, buildings![0].lng]
    : profile.university === ZZU_UNIVERSITY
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
        buildings={markers}
        center={center}
        university={profile.university ?? t("University")}
        directory={directory}
      />

      <p className="mt-3 text-[11px] leading-relaxed text-[#8a94a3]">
        {t(
          "English building names are drawn by AcademiA+. The OpenStreetMap tiles underneath keep their original place labels; only named buildings with a confirmed position get an English label.",
        )}
      </p>

      {profile.university === ZZU_UNIVERSITY ? (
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
