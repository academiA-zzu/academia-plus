import { requireRole } from "@/lib/auth";
import Image from "next/image";
import { Card, EmptyState, StudentShell } from "@/components/StudentShell";
import { CampusMap } from "./CampusMap";
import { ZZU_MAP_CENTER, ZZU_UNIVERSITY } from "@/lib/zzu-data";

export default async function MapPage() {
  const { supabase, profile } = await requireRole("student");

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
      title="Campus map"
      subtitle={`${profile.university ?? "Your university"} only. Live location is opt-in and stays on your device.`}
    >
      {!hasBuildings ? (
        <EmptyState title="No verified buildings for your university yet">
          Building coordinates must come from the campus, not from guesswork.
          Add verified rows to campus_buildings and the markers will appear.
          [need from NK]
        </EmptyState>
      ) : null}

      {profile.university === ZZU_UNIVERSITY ? (
        <div className="mb-4">
          <Card title="Downloaded campus map (OpenStreetMap)">
            <Image
              src="/universities/zzu-map.webp"
              alt="Zhengzhou University main campus map, OpenStreetMap contributors"
              width={1200}
              height={784}
              className="w-full rounded-xl border border-slate-200"
              priority
            />
            <p className="mt-2 text-xs text-slate-500">
              Source: OpenStreetMap, Zhengzhou University main campus. Saved
              locally so the map still opens when tile servers are unreachable.
            </p>
          </Card>
        </div>
      ) : null}

      <div className="mt-4">
        <Card title="Interactive map">
          <CampusMap buildings={buildings ?? []} center={center} />
        </Card>
      </div>
    </StudentShell>
  );
}
