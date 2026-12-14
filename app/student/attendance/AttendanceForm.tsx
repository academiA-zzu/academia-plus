"use client";

import { useState } from "react";
import { submitAttendance, type AttendanceResult } from "./actions";
import { useT } from "@/components/LocaleProvider";
import { FACE_CHECK_ENABLED } from "@/lib/features";
import { FaceCheck, type FaceResult } from "./FaceCheck";

/**
 * A stable, random id kept only in this browser. It is hashed on the server
 * before storage, so the database can tell "same device" without knowing what
 * the device is. Private mode may block storage; that is not an error.
 */
function readDeviceId() {
  if (typeof window === "undefined") return null;
  const key = "academia-plus:device-id";
  try {
    const existing = window.localStorage.getItem(key);
    if (existing) return existing;
    const value =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    window.localStorage.setItem(key, value);
    return value;
  } catch {
    return null;
  }
}

/**
 * One code, one location reading. The location is requested only when the
 * student presses submit — there is no background tracking, and a denied
 * permission is reported honestly instead of being treated as a fake fix.
 */
export function AttendanceForm({ avatarUrl }: { avatarUrl: string | null }) {
  const t = useT();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<AttendanceResult | null>(null);

  async function readPosition() {
    if (!("geolocation" in navigator))
      return { lat: null, lng: null, state: "unavailable" };

    const ask = (options: PositionOptions) =>
      new Promise<GeolocationPosition>((resolve, reject) =>
        navigator.geolocation.getCurrentPosition(resolve, reject, options),
      );

    try {
      const position = await ask({
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 30000,
      });
      return {
        lat: position.coords.latitude,
        lng: position.coords.longitude,
        state: "provided",
      };
    } catch {
      return { lat: null, lng: null, state: "denied" };
    }
  }

  async function submit(withLocation: boolean, face?: FaceResult) {
    setBusy(true);
    setResult(null);

    let lat: number | null = null;
    let lng: number | null = null;
    let locationState = "not_requested";

    if (withLocation) {
      const position = await readPosition();
      lat = position.lat;
      lng = position.lng;
      locationState = position.state;
    }

    const response = await submitAttendance({
      code,
      lat,
      lng,
      locationState,
      deviceId: readDeviceId(),
      faceState: face?.state,
      faceDistance: face?.distance,
    });
    setResult(response);
    setBusy(false);
    if (response.ok) setCode("");
  }

  return (
    <div>
      <div className="flex items-baseline justify-between">
        <label
          className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#64748b]"
          htmlFor="attendance-code"
        >
          {t("Class code")}
        </label>
        <span className="text-[10.5px] text-[#64748b]">
          {t("Changes every 30 seconds")}
        </span>
      </div>

      <input
        id="attendance-code"
        value={code}
        onChange={(event) =>
          setCode(event.target.value.replace(/\D/g, "").slice(0, 6))
        }
        inputMode="numeric"
        autoComplete="one-time-code"
        placeholder="••••••"
        aria-describedby="code-help"
        className="tabular mt-2 w-full rounded-xl border border-[#e2e8f0] bg-[#f8fafc] px-4 py-4 text-center text-[26px] font-semibold tracking-[0.42em] text-[#0f172a] outline-none transition placeholder:text-[#c9c2b2] focus:border-[#1d4ed8] focus:bg-white focus:ring-4 focus:ring-[#1d4ed8]/10"
      />

      <button
        type="button"
        disabled={busy || code.length !== 6}
        onClick={() => submit(true)}
        className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-[#1d4ed8] px-4 py-3 text-[13px] font-medium text-white transition hover:bg-[#1e40af] disabled:cursor-not-allowed disabled:opacity-45"
      >
        <svg
          aria-hidden
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          className="h-4 w-4"
        >
          <path
            d="M12 21s7-5.6 7-11a7 7 0 1 0-14 0c0 5.4 7 11 7 11Z"
            strokeLinejoin="round"
          />
          <circle cx="12" cy="10" r="2.6" />
        </svg>
        {busy ? t("Checking…") : t("Submit with my location")}
      </button>

      <button
        type="button"
        disabled={busy || code.length !== 6}
        onClick={() => submit(false)}
        className="mt-2 w-full rounded-xl border border-[#e2e8f0] px-4 py-2.5 text-[11.5px] font-medium text-[#64748b] transition hover:bg-[#f8fafc] disabled:opacity-45"
      >
        {t("Submit without location — the teacher may review it")}
      </button>

      {/* Face similarity is out of scope for release 1.0 (SRS v6.0). The
          component stays in place and works again when the flag is turned on. */}
      {FACE_CHECK_ENABLED ? (
        <FaceCheck
          avatarUrl={avatarUrl}
          disabled={busy || code.length !== 6}
          onComplete={(face) => void submit(true, face)}
        />
      ) : null}

      <p
        id="code-help"
        className="mt-3 text-[11px] leading-relaxed text-[#64748b]"
      >
        {t(
          "Location is read once, only when you submit. It checks whether you are inside the classroom geofence, then it is stored as a distance — never as a movement history.",
        )}
      </p>

      {result ? (
        <p
          role="status"
          className={`mt-3 rounded-xl border px-3.5 py-2.5 text-[12px] leading-relaxed ${
            result.ok
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-red-200 bg-red-50 text-red-700"
          }`}
        >
          {result.message}
        </p>
      ) : null}
    </div>
  );
}
