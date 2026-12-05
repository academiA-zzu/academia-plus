"use client";

import { useEffect, useState } from "react";
import { useLocale, useT } from "@/components/LocaleProvider";
import { dateLocale } from "@/lib/i18n";

function parts(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return { h, m, s };
}

function Unit({ value, label }: { value: number; label: string }) {
  return (
    <div className="flex flex-col items-center">
      <span className="tabular display text-[30px] font-semibold leading-none tracking-tight sm:text-[34px]">
        {String(value).padStart(2, "0")}
      </span>
      <span className="mt-1 text-[9px] uppercase tracking-[0.18em] text-white/40">
        {label}
      </span>
    </div>
  );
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
  serverNow,
}: {
  name: string;
  code: string;
  room: string | null;
  start: string;
  end: string;
  /** Render timestamp from the server, so hydration starts from one number. */
  serverNow: number;
}) {
  const startMs = new Date(start).getTime();
  const endMs = new Date(end).getTime();
  const t = useT();
  const { locale } = useLocale();
  const [now, setNow] = useState(serverNow);
  const [reminderState, setReminderState] = useState<
    "off" | "on" | "denied" | "unsupported"
  >("off");
  const [notifiedFor, setNotifiedFor] = useState<string | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    if (
      typeof Notification !== "undefined" &&
      Notification.permission === "granted"
    ) {
      setReminderState("on");
    }
    return () => window.clearInterval(id);
  }, []);

  const live = now >= startMs && now <= endMs;
  const untilStart = startMs - now;
  const soon = !live && untilStart > 0 && untilStart <= 30 * 60 * 1000;
  const remaining = live ? parts(endMs - now) : parts(untilStart);
  const progress = live
    ? Math.min(100, Math.max(0, ((now - startMs) / (endMs - startMs)) * 100))
    : 0;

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
    <div className="relative overflow-hidden rounded-[18px] bg-[#082642] p-5 text-white shadow-[0_20px_40px_-24px_rgba(8,38,66,0.7)] sm:p-6">
      <div
        aria-hidden
        className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-[radial-gradient(circle,rgba(176,132,44,0.32),transparent_66%)]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-[#b0842c]/50 to-transparent"
      />

      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#d9bc7d]">
            {live ? (
              <>
                <span className="relative flex h-1.5 w-1.5">
                  <span className="pulse-ring absolute inset-0 rounded-full bg-emerald-400" />
                  <span className="relative h-1.5 w-1.5 rounded-full bg-emerald-400" />
                </span>
                {t("Class in progress")}
              </>
            ) : (
              t("Next class")
            )}
          </p>
          <p className="display mt-2 truncate text-[21px] font-semibold leading-snug sm:text-[24px]">
            {name}
          </p>
          <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-white/55">
            <span className="rounded bg-white/10 px-1.5 py-0.5 font-medium text-white/80">
              {code}
            </span>
            <span>
              {new Date(start).toLocaleString(dateLocale(locale), {
                timeZone: "Asia/Shanghai",
                weekday: "short",
                day: "numeric",
                month: "short",
                hour: "2-digit",
                minute: "2-digit",
                hour12: true,
              })}
            </span>
            {room ? (
              <>
                <span className="text-white/25">·</span>
                <span>{room}</span>
              </>
            ) : null}
          </p>
        </div>

        <span className="shrink-0 rounded-full border border-white/15 bg-white/[0.06] px-2.5 py-1 text-[9.5px] uppercase tracking-[0.14em] text-white/55">
          {live ? t("Ends in") : t("Starts in")}
        </span>
      </div>

      <div className="relative mt-5 flex items-end gap-4">
        {remaining.h > 0 ? (
          <>
            <Unit value={remaining.h} label={t("hours")} />
            <span className="pb-4 text-white/20">:</span>
          </>
        ) : null}
        <Unit value={remaining.m} label={t("minutes")} />
        <span className="pb-4 text-white/20">:</span>
        <Unit value={remaining.s} label={t("seconds")} />
      </div>

      {live ? (
        <div className="relative mt-4">
          <div className="h-1 overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-[#d0a44a] transition-[width] duration-1000"
              style={{ width: `${progress}%` }}
            />
          </div>
          <p className="mt-1.5 text-[10.5px] text-white/40">
            {t("{n}% of this session has passed.", {
              n: Math.round(progress),
            })}
          </p>
        </div>
      ) : null}

      {soon ? (
        <p className="relative mt-4 rounded-lg border border-[#d0a44a]/35 bg-[#d0a44a]/10 px-3 py-2 text-[11.5px] font-medium text-[#f0d9a4]">
          {t(
            "Starts within 30 minutes — check the room and the class code before you leave.",
          )}
        </p>
      ) : null}

      <div className="relative mt-4 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={enableReminder}
          disabled={reminderState === "on"}
          className="rounded-lg border border-white/20 bg-white/[0.07] px-3 py-1.5 text-[11px] font-medium text-white/85 transition hover:bg-white/[0.14] disabled:cursor-default disabled:opacity-70"
        >
          {reminderState === "on"
            ? t("Reminder on for this device")
            : t("Remind me 30 minutes before class")}
        </button>
        {reminderState === "denied" ? (
          <span className="text-[10.5px] text-red-300">
            {t("Notifications are blocked; the in-app banner still works.")}
          </span>
        ) : null}
        {reminderState === "unsupported" ? (
          <span className="text-[10.5px] text-white/45">
            {t("No push support here; the in-app banner still works.")}
          </span>
        ) : null}
      </div>
    </div>
  );
}
