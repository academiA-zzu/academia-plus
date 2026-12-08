"use server";

import { createHash } from "node:crypto";
import { isIP } from "node:net";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { distanceMetres } from "@/lib/student";
import { isCheckinWindowOpen } from "@/lib/attendance-core";
import { rateLimitMessage, takeRateLimit } from "@/lib/rate-limit";

export type AttendanceResult = { ok: boolean; message: string };

function hashCode(code: string) {
  return createHash("sha256").update(code).digest("hex");
}

/** One-way device fingerprint. The raw browser id never reaches the database. */
function hashDevice(deviceId: string | null | undefined) {
  const value = deviceId?.trim();
  if (!value || value.length < 8) return null;
  return createHash("sha256")
    .update(`academia-plus:device:v1:${value}`)
    .digest("hex");
}

function normaliseIp(value: string | null | undefined) {
  if (!value) return null;
  let candidate = value.split(",")[0]?.trim() ?? "";
  if (!candidate) return null;
  // [2001:db8::1]:443 and 203.0.113.4:443 are both headers, not addresses.
  if (candidate.startsWith("[")) {
    const end = candidate.indexOf("]");
    if (end > 0) candidate = candidate.slice(1, end);
  } else if (/^\d{1,3}(\.\d{1,3}){3}:\d+$/.test(candidate)) {
    candidate = candidate.split(":")[0];
  }
  return isIP(candidate) ? candidate : null;
}

async function readRequestMeta() {
  const store = await headers();
  const ip = normaliseIp(
    store.get("x-forwarded-for") ??
      store.get("x-real-ip") ??
      store.get("cf-connecting-ip"),
  );
  return { ip };
}

type ActiveSession = {
  id: string;
  class_id: string;
  code_expires_at: string | null;
  classroom_lat: number | null;
  classroom_lng: number | null;
  geofence_metres: number | null;
  status: string;
  starts_at: string | null;
  created_at: string | null;
  checkin_closes_at: string | null;
};

/**
 * Finds the one open session that owns this code.
 *
 * The hash filter is what rejects an old code: when the teacher rotates, the
 * previous hash is overwritten, so a screenshot from half a minute ago matches
 * nothing. Expiry and status are checked again below on the returned row.
 */
async function findSessionByCode(
  supabase: Awaited<ReturnType<typeof requireRole>>["supabase"],
  classIds: string[],
  code: string,
): Promise<{ session: ActiveSession | null; error: string | null }> {
  const extended =
    "id, class_id, code_expires_at, classroom_lat, classroom_lng, geofence_metres, status, starts_at, created_at, checkin_closes_at";
  const base =
    "id, class_id, code_expires_at, classroom_lat, classroom_lng, geofence_metres, status, starts_at, created_at";

  const run = async (columns: string) =>
    supabase
      .from("sessions")
      .select(columns)
      .in("class_id", classIds)
      .eq("code_hash", hashCode(code))
      .eq("status", "open")
      .gte("code_expires_at", new Date().toISOString())
      .order("code_expires_at", { ascending: false })
      .limit(1);

  let result = await run(extended);
  if (
    result.error &&
    /checkin_closes_at|column .* does not exist/i.test(result.error.message)
  ) {
    result = await run(base);
  }

  if (result.error) return { session: null, error: result.error.message };
  const row = result.data?.[0] as unknown as ActiveSession | undefined;
  return { session: row ?? null, error: null };
}

/**
 * Marks attendance for the signed-in student.
 *
 * A code alone is not enough: someone at home could receive it in a chat. The
 * browser therefore also sends one location reading and one stable device id,
 * and the server compares the location with the classroom the teacher set.
 * A failed location check does not silently punish anyone — it is recorded as
 * `outside` or `denied`, and the attendance row is marked for review instead
 * of being presented as verified.
 *
 * Three rules are enforced here, not in the browser:
 *   1. the code must match the current hash (an old code matches nothing),
 *   2. the two-minute check-in window must still be open,
 *   3. the unique (session_id, student_id) index refuses a second check-in.
 */
export async function submitAttendance(input: {
  code: string;
  lat: number | null;
  lng: number | null;
  locationState: string;
  deviceId?: string | null;
  faceState?: "matched" | "mismatch" | "no_reference" | "unavailable";
  faceDistance?: number | null;
}): Promise<AttendanceResult> {
  const { supabase, user } = await requireRole("student");
  const code = input.code.trim();

  const limiter = await takeRateLimit(
    supabase,
    `checkin:${user.id}`,
    20,
    10 * 60,
  );
  if (!limiter.allowed) {
    return {
      ok: false,
      message:
        rateLimitMessage(limiter, "check-in attempts") ??
        "Too many check-in attempts. Wait a moment and try again.",
    };
  }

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

  const { session, error: lookupError } = await findSessionByCode(
    supabase,
    classIds,
    code,
  );

  if (lookupError) {
    return { ok: false, message: lookupError };
  }

  if (!session) {
    return {
      ok: false,
      message:
        "That code is not active for your classes. Ask the teacher for the current code — it changes every 30 seconds.",
    };
  }

  const now = new Date();

  if (!isCheckinWindowOpen(session, now)) {
    return {
      ok: false,
      message:
        "The two-minute check-in window for this session has closed. Ask your teacher to mark you manually.",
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

  const { ip } = await readRequestMeta();
  const deviceHash = hashDevice(input.deviceId);
  const proof = {
    student_lat: input.lat,
    student_lng: input.lng,
    distance_metres: distance,
    location_state: locationState,
    device_hash: deviceHash,
    ip_address: ip,
    note: input.faceState
      ? `Face similarity: ${input.faceState}${input.faceDistance != null ? ` (distance ${input.faceDistance})` : ""}. This is not liveness detection.`
      : null,
  };
  const base = {
    session_id: session.id,
    student_id: user.id,
    status: "present" as const,
    method: "code" as const,
  };

  let inserted = await supabase.from("attendance").insert({ ...base, ...proof });

  // Older databases do not have the location/device columns yet; attendance
  // itself should still be recorded, just without the extra proof.
  if (inserted.error && /student_lat|location_state|distance_metres/i.test(inserted.error.message)) {
    inserted = await supabase.from("attendance").insert({
      ...base,
      device_hash: deviceHash,
      ip_address: ip,
    });
  }

  if (
    inserted.error &&
    /device_hash|ip_address|column .* does not exist/i.test(inserted.error.message)
  ) {
    inserted = await supabase.from("attendance").insert(base);
  }

  if (inserted.error) {
    if (inserted.error.code === "23505") {
      return {
        ok: false,
        message: "Attendance is already recorded for this session.",
      };
    }
    return { ok: false, message: inserted.error.message };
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
    // Best effort: the teacher already sees location_state on the roster even
    // if an older database has no insert policy on attendance_flags yet.
    const { data: existing } = await supabase
      .from("attendance_flags")
      .select("id")
      .eq("session_id", session.id)
      .eq("student_id", user.id)
      .eq("flag_type", "outside_geofence")
      .maybeSingle();

    if (!existing) {
      await supabase.from("attendance_flags").insert({
        session_id: session.id,
        student_id: user.id,
        flag_type: "outside_geofence",
        detail: {
          distance_metres: distance,
          allowed: session.geofence_metres ?? 150,
        },
      });
    }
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
