import { requireRole } from "@/lib/auth";
import { Card, EmptyState, StudentShell } from "@/components/StudentShell";
import { CampusMap } from "./CampusMap";

export default async function MapPage() {
  const { supabase, profile } = await requireRole("student");

  const { data: buildings, error } = await supabase
    .from("campus_buildings")
    .select("id, name, kind, lat, lng")
    .eq("university", profile.university ?? "");

  const hasBuildings = !error && (buildings?.length ?? 0) > 0;
  const center: [number, number] = hasBuildings
    ? [buildings![0].lat, buildings![0].lng]
    : [34.7466, 113.6254]; // Zhengzhou city centre only, until buildings exist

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

      <div className="mt-4">
        <Card title="Map">
          <CampusMap buildings={buildings ?? []} center={center} />
        </Card>
      </div>
    </StudentShell>
  );
}
