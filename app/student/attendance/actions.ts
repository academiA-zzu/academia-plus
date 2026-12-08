"use server";

import { createHash } from "node:crypto";
import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { distanceMetres } from "@/lib/student";

export type AttendanceResult = { ok: boolean; message: string };

function hashCode(code: string) {
  return createHash("sha256").update(code).digest("hex");
}

/**
 * Marks attendance for the signed-in student.
 *
 * A code alone is not enough: someone at home could receive it in a chat.
 * The browser therefore also sends one location reading, and the server
 * compares it with the classroom the faculty member set. A failed location
 * check does not silently punish anyone — it is recorded as `outside` or
 * `denied`, and the attendance row is marked for review instead of being
 * presented as verified.
 */
export async function submitAttendance(input: {
  code: string;
  lat: number | null;
  lng: number | null;
  locationState: string;
  faceState?: "matched" | "mismatch" | "no_reference" | "unavailable";
  faceDistance?: number | null;
}): Promise<AttendanceResult> {
  const { supabase, user } = await requireRole("student");
  const code = input.code.trim();

  if (!/^\d{6}$/.test(code)) {
    return { ok: false, message: "Enter the 6-digit code shown in class." };
  }

  const { data: memberships } = await supabase
    .from("class_members")
    .select("class_id")
    .eq("student_id", user.id);

  const classIds = (memberships ?? []).map((m) => m.class_id);
  if (classIds.length === 0) {
    return { ok: false, message: "You are not enrolled in any class yet." };
  }

  const now = new Date().toISOString();
  const { data: sessions } = await supabase
    .from("sessions")
    .select(
      "id, class_id, code_expires_at, classroom_lat, classroom_lng, geofence_metres, status",
    )
    .in("class_id", classIds)
    .eq("code_hash", hashCode(code))
    .gte("code_expires_at", now)
    .order("code_expires_at", { ascending: false })
    .limit(1);

  const session = sessions?.[0];
  if (!session) {
    return {
      ok: false,
      message:
        "That code is not active for your classes. Ask the teacher for the current code — it changes every 30 seconds.",
    };
  }

  let distance: number | null = null;
  let locationState = input.locationState;

  if (
    session.classroom_lat !== null &&
    session.classroom_lng !== null &&
    input.lat !== null &&
    input.lng !== null
  ) {
    distance = distanceMetres(
      input.lat,
      input.lng,
      session.classroom_lat,
      session.classroom_lng,
    );
    locationState =
      distance <= (session.geofence_metres ?? 150) ? "verified" : "outside";
  }

  const { error } = await supabase.from("attendance").insert({
    session_id: session.id,
    student_id: user.id,
    status: "present",
    method: "code",
    student_lat: input.lat,
    student_lng: input.lng,
    distance_metres: distance,
    location_state: locationState,
    note: input.faceState
      ? `Face similarity: ${input.faceState}${input.faceDistance != null ? ` (distance ${input.faceDistance})` : ""}. This is not liveness detection.`
      : null,
  });

  if (error) {
    if (error.code === "23505") {
      return {
        ok: false,
        message: "Attendance is already recorded for this session.",
      };
    }
    // Older databases do not have the location columns yet; attendance itself
    // should still be recorded, just without the location proof.
    if (/student_lat|location_state|distance_metres/i.test(error.message)) {
      const retry = await supabase.from("attendance").insert({
        session_id: session.id,
        student_id: user.id,
        status: "present",
        method: "code",
      });
      if (retry.error) {
        return { ok: false, message: retry.error.message };
      }
      revalidatePath("/student/attendance");
      return {
        ok: true,
        message:
          "Attendance recorded. Location was not stored on this database yet.",
      };
    }
    return { ok: false, message: error.message };
  }

  if (input.faceState === "mismatch") {
    await supabase.from("attendance_flags").insert({
      session_id: session.id,
      student_id: user.id,
      flag_type: "face_mismatch",
      detail: { distance: input.faceDistance, note: "Photo similarity only" },
    });
  }

  if (locationState === "outside") {
    await supabase.from("attendance_flags").insert({
      session_id: session.id,
      student_id: user.id,
      flag_type: "outside_geofence",
      detail: { distance_metres: distance, allowed: session.geofence_metres },
    });
  }

  revalidatePath("/student/attendance");
  revalidatePath("/student");

  if (locationState === "verified") {
    return {
      ok: true,
      message:
        input.faceState === "matched"
          ? "Present. Location verified and face similarity matched (not liveness)."
          : "Present. Location verified inside the classroom.",
    };
  }
  if (input.faceState === "mismatch") {
    await supabase.from("attendance_flags").insert({
      session_id: session.id,
      student_id: user.id,
      flag_type: "face_mismatch",
      detail: { distance: input.faceDistance, note: "Photo similarity only" },
    });
  }

  if (locationState === "outside") {
    return {
      ok: true,
      message: `Recorded, but flagged: you appear to be ${distance} m away. The teacher will review it.`,
    };
  }
  return {
    ok: true,
    message:
      "Attendance recorded. Location was not verified, so the teacher may review it.",
  };
}
