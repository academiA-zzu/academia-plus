import { requireRole } from "@/lib/auth";
import Image from "next/image";
import { Badge, Card, StudentShell } from "@/components/StudentShell";
import { CampusMap } from "./CampusMap";
import {
  ZZU_MAP_CENTER,
  ZZU_UNIVERSITY,
  zzuBuildingDirectory,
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
        "{university} only. Live location is opt-in and stays on your device.",
        { university: profile.university ?? t("University") },
      )}
    >
      <Card
        title={t("Interactive map")}
        action={
          <Badge tone={hasBuildings ? "good" : "warn"}>
            {hasBuildings
              ? t("{n} buildings", { n: buildings!.length })
              : t("No building markers yet")}
          </Badge>
        }
      >
        <CampusMap
          buildings={buildings ?? []}
          center={center}
          directory={
            profile.university === ZZU_UNIVERSITY ? zzuBuildingDirectory : []
          }
        />
        {!hasBuildings ? (
          <p className="mt-3 rounded-lg border border-[#efe4c8] bg-[#fdf8ec] px-3 py-2 text-[11px] leading-relaxed text-[#8a6a1f]">
            {t(
              "Classroom markers appear once verified coordinates are added to campus_buildings. Until then the map still shows the campus and your own position. [need from NK]",
            )}
          </p>
        ) : null}
      </Card>

      {profile.university === ZZU_UNIVERSITY ? (
        <div className="mt-4">
          <Card
            title={t("Saved map — works offline")}
            action={
              <span className="text-[10.5px] text-[#9a9181]">
                OpenStreetMap
              </span>
            }
          >
            <div className="overflow-hidden rounded-xl border border-[#e6e1d6]">
              <Image
                src="/universities/zzu-map.webp"
                alt={t(
                  "Zhengzhou University main campus map, OpenStreetMap contributors",
                )}
                width={1200}
                height={784}
                className="w-full"
                priority
              />
            </div>
            <p className="mt-2 text-[10.5px] leading-relaxed text-[#9a9181]">
              {t(
                "Zhengzhou University main campus, saved locally so the map still opens when a tile server is unreachable. Map data © OpenStreetMap contributors.",
              )}
            </p>
          </Card>
        </div>
      ) : null}
    </StudentShell>
  );
}
