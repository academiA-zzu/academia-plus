"use client";

import { useEffect, useState } from "react";

function parts(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return `${h > 0 ? `${h}h ` : ""}${m}m ${s}s`;
}

/**
 * The next class, ticking every second. The 30-minute reminder is derived
 * from the same timestamp, so the banner and the countdown can never disagree.
 */
export function NextClassCountdown({
  name,
  code,
  room,
  start,
  end,
}: {
  name: string;
  code: string;
  room: string | null;
  start: string;
  end: string;
}) {
  const startMs = new Date(start).getTime();
  const endMs = new Date(end).getTime();
  const [now, setNow] = useState(() => Date.now());
  const [reminderState, setReminderState] = useState<
    "off" | "on" | "denied" | "unsupported"
  >("off");
  const [notifiedFor, setNotifiedFor] = useState<string | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const live = now >= startMs && now <= endMs;
  const untilStart = startMs - now;
  const soon = !live && untilStart > 0 && untilStart <= 30 * 60 * 1000;

  // The 30-minute reminder: an in-app banner always, plus a browser
  // notification if the student has explicitly allowed it on this device.
  useEffect(() => {
    if (!soon || reminderState !== "on" || notifiedFor === start) return;
    if (
      typeof Notification === "undefined" ||
      Notification.permission !== "granted"
    )
      return;

    new Notification(`Class in 30 minutes: ${code}`, {
      body: `${name}${room ? ` · ${room}` : ""} · ${new Date(start).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`,
      tag: `class-${start}`,
    });
    setNotifiedFor(start);
  }, [soon, reminderState, notifiedFor, start, code, name, room]);

  async function enableReminder() {
    if (typeof Notification === "undefined") {
      setReminderState("unsupported");
      return;
    }
    const permission = await Notification.requestPermission();
    setReminderState(permission === "granted" ? "on" : "denied");
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
        {live ? "Class in progress" : "Next class"}
      </p>
      <p className="mt-2 text-lg font-semibold">
        {code} · {name}
      </p>
      <p className="mt-1 text-sm text-slate-600">
        {new Date(start).toLocaleString([], {
          weekday: "short",
          hour: "2-digit",
          minute: "2-digit",
        })}
        {room ? ` · ${room}` : ""}
      </p>

      <p className="mt-3 text-2xl font-semibold text-[#0b4a8f]">
        {live
          ? `Ends in ${parts(endMs - now)}`
          : `Starts in ${parts(untilStart)}`}
      </p>

      {soon ? (
        <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800">
          Class starts within 30 minutes. Check the room and your attendance
          code before you leave.
        </p>
      ) : null}

      <div className="mt-3 flex items-center gap-2">
        <button
          type="button"
          onClick={enableReminder}
          disabled={reminderState === "on"}
          className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-60"
        >
          {reminderState === "on"
            ? "30-minute reminder on"
            : "Remind me 30 minutes before class"}
        </button>
        {reminderState === "denied" ? (
          <span className="text-xs text-red-600">
            Notifications are blocked in browser settings; the in-app banner
            still works.
          </span>
        ) : null}
        {reminderState === "unsupported" ? (
          <span className="text-xs text-slate-500">
            This browser has no push notifications; the in-app banner still
            works.
          </span>
        ) : null}
      </div>
    </div>
  );
}
