"use client";

import { useState } from "react";
import { submitAttendance, type AttendanceResult } from "./actions";

/**
 * One code, one location reading. The location is requested only when the
 * student presses submit — there is no background tracking, and a denied
 * permission is reported honestly instead of being treated as a fake fix.
 */
export function AttendanceForm() {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<AttendanceResult | null>(null);

  async function submit(withLocation: boolean) {
    setBusy(true);
    setResult(null);

    let lat: number | null = null;
    let lng: number | null = null;
    let locationState = "not_requested";

    if (withLocation) {
      if (!("geolocation" in navigator)) {
        locationState = "unavailable";
      } else {
        try {
          const position = await new Promise<GeolocationPosition>(
            (resolve, reject) =>
              navigator.geolocation.getCurrentPosition(resolve, reject, {
                enableHighAccuracy: true,
                timeout: 10000,
                maximumAge: 30000,
              }),
          );
          lat = position.coords.latitude;
          lng = position.coords.longitude;
          locationState = "provided";
        } catch {
          locationState = "denied";
        }
      }
    }

    const response = await submitAttendance({ code, lat, lng, locationState });
    setResult(response);
    setBusy(false);
    if (response.ok) setCode("");
  }

  return (
    <div>
      <label className="block text-sm font-medium" htmlFor="attendance-code">
        6-digit class code
      </label>
      <input
        id="attendance-code"
        value={code}
        onChange={(event) =>
          setCode(event.target.value.replace(/\D/g, "").slice(0, 6))
        }
        inputMode="numeric"
        autoComplete="one-time-code"
        placeholder="123456"
        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-center text-xl tracking-[0.4em] outline-none focus:border-[#0b4a8f] focus:ring-2 focus:ring-[#0b4a8f]/20"
      />

      <button
        type="button"
        disabled={busy || code.length !== 6}
        onClick={() => submit(true)}
        className="mt-3 w-full rounded-lg bg-[#0b4a8f] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-[#093a72] disabled:opacity-50"
      >
        {busy ? "Checking…" : "Submit with my location"}
      </button>
      <button
        type="button"
        disabled={busy || code.length !== 6}
        onClick={() => submit(false)}
        className="mt-2 w-full rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
      >
        Submit without location (teacher may review)
      </button>

      <p className="mt-2 text-xs text-slate-500">
        Your location is read once, only when you submit. It is used to check
        whether you are inside the classroom geofence, then stored as a distance
        — not as a movement history.
      </p>

      {result ? (
        <p
          role="status"
          className={`mt-3 rounded-lg px-3 py-2 text-sm ${
            result.ok
              ? "border border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border border-red-200 bg-red-50 text-red-700"
          }`}
        >
          {result.message}
        </p>
      ) : null}
    </div>
  );
}
