"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Badge,
  Card,
  EmptyState,
  field,
  label,
  primaryButton,
  quietButton,
} from "@/components/ui";
import {
  closeSession,
  markStudent,
  openSession,
  rotateSessionCode,
  sessionSnapshot,
  type SessionSnapshot,
  type SessionStudent,
} from "../actions";

export type ConsoleClass = {
  id: string;
  code: string;
  name: string;
  students: number;
};

export type OpenSessionInfo = {
  id: string;
  classId: string;
  classCode: string;
  topic: string | null;
  windowSecs: number;
};

type ActiveSession = {
  id: string;
  classId: string;
  classCode: string;
  topic: string | null;
  code: string;
  windowSecs: number;
  expiresAt: number;
};

const CODE_SECONDS = 30;

function randomCode() {
  const values = new Uint32Array(1);
  crypto.getRandomValues(values);
  return String(values[0] % 1_000_000).padStart(6, "0");
}

function todayInChina() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function currentPosition(timeoutMs = 6000) {
  return new Promise<{ lat: number; lng: number } | null>((resolve) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      resolve(null);
      return;
    }
    let settled = false;
    const finish = (value: { lat: number; lng: number } | null) => {
      if (settled) return;
      settled = true;
      resolve(value);
    };
    window.setTimeout(() => finish(null), timeoutMs);
    navigator.geolocation.getCurrentPosition(
      (position) =>
        finish({
          lat: Number(position.coords.latitude.toFixed(6)),
          lng: Number(position.coords.longitude.toFixed(6)),
        }),
      () => finish(null),
      { enableHighAccuracy: true, timeout: timeoutMs, maximumAge: 0 },
    );
  });
}

/**
 * The live attendance console.
 *
 * The six-digit code never reaches the database in plain form — only its
 * SHA-256 — so the browser is the one place it exists. That is why the code is
 * generated here, kept in memory, and replaced every 30 seconds: a reload
 * discards it, and the teacher issues a new one instead of recovering an old
 * one from storage.
 */
export function SessionConsole({
  classes,
  openSessions,
}: {
  classes: ConsoleClass[];
  openSessions: OpenSessionInfo[];
}) {
  const router = useRouter();
  const [classId, setClassId] = useState(classes[0]?.id ?? "");
  const [topic, setTopic] = useState("");
  const [shareLocation, setShareLocation] = useState(false);
  const [active, setActive] = useState<ActiveSession | null>(null);
  const [remaining, setRemaining] = useState(0);
  const [snapshot, setSnapshot] = useState<SessionSnapshot | null>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(
    null,
  );
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const rotating = useRef(false);

  /* ---- the 30-second rotation -------------------------------------- */
  useEffect(() => {
    if (!active) return;
    let cancelled = false;

    const tick = async () => {
      const left = active.expiresAt - Date.now();
      if (left > 0) {
        setRemaining(left);
        return;
      }
      if (rotating.current) return;
      rotating.current = true;
      const next = randomCode();
      const result = await rotateSessionCode(active.id, next);
      rotating.current = false;
      if (cancelled) return;
      if (result.ok) {
        setActive((current) =>
          current
            ? {
                ...current,
                code: next,
                expiresAt: Date.now() + current.windowSecs * 1000,
              }
            : current,
        );
        setRemaining(CODE_SECONDS * 1000);
      } else {
        setMessage({ ok: false, text: result.message });
      }
    };

    void tick();
    const timer = window.setInterval(tick, 250);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [active]);

  /* ---- who has marked -------------------------------------------------
   * One request at a time, four seconds after the previous one finished. A
   * fixed five-second interval was overlapping itself: each snapshot takes a
   * few round trips, so a slow reply could land after a newer one and put an
   * older roster back on screen. The sequence number makes the last request
   * started the only one allowed to write state. */
  const sequence = useRef(0);

  const refresh = useCallback(async (sessionId: string) => {
    const mine = ++sequence.current;
    const result = await sessionSnapshot(sessionId);
    if (result.ok && mine === sequence.current) setSnapshot(result);
    return result;
  }, []);

  useEffect(() => {
    if (!active) return;
    let cancelled = false;
    let timer: number | undefined;

    const run = async () => {
      await refresh(active.id);
      if (!cancelled) timer = window.setTimeout(run, 4000);
    };

    void run();
    return () => {
      cancelled = true;
      if (timer) window.clearTimeout(timer);
    };
  }, [active?.id, refresh]);

  async function start() {
    const klass = classes.find((row) => row.id === classId);
    if (!klass) return;
    setBusy(true);
    setMessage(null);
    const code = randomCode();
    const point = shareLocation ? await currentPosition() : null;
    const result = await openSession({
      classId: klass.id,
      topic,
      date: todayInChina(),
      code,
      lat: point?.lat ?? null,
      lng: point?.lng ?? null,
    });
    setBusy(false);

    if (!result.ok || !result.id) {
      setMessage({ ok: false, text: result.message });
      return;
    }

    setSnapshot(null);
    setActive({
      id: result.id,
      classId: klass.id,
      classCode: klass.code,
      topic: topic.trim() || "Class session",
      code,
      windowSecs: CODE_SECONDS,
      expiresAt: Date.now() + CODE_SECONDS * 1000,
    });
    setRemaining(CODE_SECONDS * 1000);
    setTopic("");
    setMessage({
      ok: true,
      text: point
        ? `${result.message} Classroom point saved — 150 m geofence active.`
        : result.message,
    });
    router.refresh();
  }

  async function issueNewCode(session: OpenSessionInfo) {
    setBusy(true);
    setMessage(null);
    const code = randomCode();
    const result = await rotateSessionCode(session.id, code);
    setBusy(false);
    if (!result.ok) {
      setMessage({ ok: false, text: result.message });
      return;
    }
    setSnapshot(null);
    setActive({
      id: session.id,
      classId: session.classId,
      classCode: session.classCode,
      topic: session.topic,
      code,
      windowSecs: session.windowSecs || CODE_SECONDS,
      expiresAt: Date.now() + (session.windowSecs || CODE_SECONDS) * 1000,
    });
    setRemaining((session.windowSecs || CODE_SECONDS) * 1000);
    setMessage({ ok: true, text: "New code issued for the open session." });
  }

  async function close() {
    if (!active) return;
    setBusy(true);
    const result = await closeSession(active.id);
    setBusy(false);
    if (!result.ok) {
      setMessage({ ok: false, text: result.message });
      return;
    }
    setActive(null);
    setSnapshot(null);
    setMessage({ ok: true, text: result.message });
    router.refresh();
  }

  async function mark(
    student: SessionStudent,
    status: "present" | "late" | "absent",
  ) {
    if (!active) return;

    // Show the change immediately; the server call and the next snapshot
    // confirm it. Without this the button looked dead for the length of a
    // round trip, which on a phone is long enough to press twice.
    setSnapshot((current) => {
      if (!current?.students) return current;
      const students = current.students.map((row) =>
        row.id === student.id ? { ...row, status } : row,
      );
      return {
        ...current,
        students,
        marked: students.filter(
          (row) =>
            row.status === "present" ||
            row.status === "late" ||
            row.status === "excused",
        ).length,
      };
    });

    const result = await markStudent({
      sessionId: active.id,
      studentId: student.id,
      status,
    });
    if (!result.ok) {
      setMessage({ ok: false, text: result.message });
      await refresh(active.id);
      return;
    }
    await refresh(active.id);
  }

  async function copyCode() {
    if (!active) return;
    try {
      await navigator.clipboard.writeText(active.code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setMessage({ ok: false, text: "The browser blocked the clipboard." });
    }
  }

  const students = snapshot?.students ?? [];
  const marked = snapshot?.marked ?? 0;
  const total = snapshot?.total ?? 0;
  const secondsLeft = Math.max(0, Math.ceil(remaining / 1000));
  const progress = active
    ? Math.max(0, Math.min(100, (remaining / (active.windowSecs * 1000)) * 100))
    : 0;

  return (
    <div className="space-y-5">
      {message ? (
        <p
          role="status"
          className={`rounded-lg border px-3.5 py-2.5 text-[12px] leading-relaxed ${
            message.ok
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-amber-200 bg-amber-50 text-amber-900"
          }`}
        >
          {message.text}
        </p>
      ) : null}

      {openSessions.length > 0 && !active ? (
        <div className="rounded-xl border border-[#bfdbfe] bg-[#eff6ff] px-4 py-3.5">
          <p className="text-[12px] font-semibold text-[#1e40af]">
            A session is already open
          </p>
          {openSessions.map((session) => (
            <div
              key={session.id}
              className="mt-2 flex flex-wrap items-center justify-between gap-3"
            >
              <p className="text-[11.5px] text-[#1e40af]">
                {session.classCode} · {session.topic ?? "Class session"}
              </p>
              <button
                type="button"
                onClick={() => void issueNewCode(session)}
                disabled={busy}
                className={quietButton}
              >
                Issue a new code
              </button>
            </div>
          ))}
          <p className="mt-2 text-[10.5px] leading-relaxed text-[#3b82f6]">
            The previous code cannot be shown again — only its hash is stored.
            Issuing a new one replaces it.
          </p>
        </div>
      ) : null}

      {active ? (
        <Card
          title="Session open"
          action={
            <Badge tone="good">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
              Live
            </Badge>
          }
        >
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[11px] uppercase tracking-[0.12em] text-[#64748b]">
                {active.classCode}
              </p>
              <p className="mt-0.5 text-[13px] font-medium text-[#334155]">
                {active.topic}
              </p>
            </div>
            <p className="tabular text-[12px] text-[#475569]">
              <span className="font-semibold text-[#0f172a]">{marked}</span> of{" "}
              {total || "—"} marked
              {snapshot?.flags ? (
                <span className="ml-2 text-amber-700">
                  · {snapshot.flags} flagged
                </span>
              ) : null}
            </p>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-[#e5e7eb] bg-[#f8fafc] px-4 py-4">
            <p className="tabular select-all text-[34px] font-semibold leading-none tracking-[0.18em] text-[#0f172a]">
              {active.code.slice(0, 3)}
              <span className="mx-1.5 text-[#cbd5e1]">·</span>
              {active.code.slice(3)}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void copyCode()}
                className={quietButton}
              >
                {copied ? "Copied" : "Copy"}
              </button>
              <button
                type="button"
                onClick={() => void close()}
                disabled={busy}
                className={quietButton}
              >
                Close session
              </button>
              <button
                type="button"
                onClick={() => setActive(null)}
                disabled={busy}
                className={quietButton}
              >
                Another class
              </button>
            </div>
          </div>

          <div className="mt-3">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#eef2f7]">
              <div
                className="h-full rounded-full bg-[#1d4ed8] transition-[width] duration-200 ease-linear"
                style={{ width: `${progress}%` }}
              />
            </div>
            <p className="mt-1.5 text-[11px] text-[#64748b]">
              A new code appears in{" "}
              <span className="tabular font-semibold text-[#1d4ed8]">
                {secondsLeft}s
              </span>
              . Students type it in their attendance screen; the server checks
              the hash and the classroom distance, 150 m.
            </p>
          </div>

          <div className="mt-5">
            <div className="mb-2 flex items-center justify-between gap-3">
              <h3 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#64748b]">
                Roster
              </h3>
              <button
                type="button"
                onClick={() => void refresh(active.id)}
                className="text-[11px] font-medium text-[#1d4ed8] hover:underline"
              >
                Refresh
              </button>
            </div>

            {snapshot === null ? (
              <p className="rounded-lg border border-dashed border-[#d5dae1] bg-[#f8fafc] px-4 py-5 text-center text-[12px] text-[#64748b]">
                Loading the roster…
              </p>
            ) : students.length === 0 ? (
              <p className="rounded-lg border border-dashed border-[#d5dae1] bg-[#f8fafc] px-4 py-5 text-center text-[12px] text-[#64748b]">
                No student is on this class roster yet, so there is nobody to
                mark.
              </p>
            ) : (
              <ul className="max-h-[26rem] divide-y divide-[#f1f5f9] overflow-y-auto rounded-lg border border-[#e5e7eb]">
                {students.map((student) => (
                  <li
                    key={student.id}
                    className="flex flex-wrap items-center justify-between gap-2 px-3 py-2"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-[12px] font-medium text-[#1e293b]">
                        {student.full_name ?? student.email}
                      </p>
                      <p className="tabular text-[10.5px] text-[#64748b]">
                        {student.student_no ?? student.email}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {student.location_state === "outside" ? (
                        <Badge tone="warn">Outside 150 m</Badge>
                      ) : null}
                      {student.flags?.includes("face_mismatch") ? (
                        <Badge tone="bad">
                          <span title="Photo similarity only — not liveness detection. Ask to see the student and confirm.">
                            Face check mismatch
                          </span>
                        </Badge>
                      ) : null}
                      {student.flags?.includes("same_device") ? (
                        <Badge tone="warn">Same device</Badge>
                      ) : null}
                      {student.status ? (
                        <Badge
                          tone={
                            student.status === "present"
                              ? "good"
                              : student.status === "late"
                                ? "warn"
                                : student.status === "excused"
                                  ? "info"
                                  : "bad"
                          }
                        >
                          {student.status}
                        </Badge>
                      ) : (
                        <Badge tone="neutral">Not marked</Badge>
                      )}
                      <button
                        type="button"
                        onClick={() => void mark(student, "present")}
                        className="rounded-md border border-emerald-200 px-2 py-1 text-[10.5px] font-medium text-emerald-700 transition hover:bg-emerald-50"
                      >
                        Present
                      </button>
                      <button
                        type="button"
                        onClick={() => void mark(student, "late")}
                        className="rounded-md border border-amber-200 px-2 py-1 text-[10.5px] font-medium text-amber-800 transition hover:bg-amber-50"
                      >
                        Late
                      </button>
                      <button
                        type="button"
                        onClick={() => void mark(student, "absent")}
                        className="rounded-md border border-[#e5e7eb] px-2 py-1 text-[10.5px] font-medium text-[#64748b] transition hover:bg-[#f5f7fa]"
                      >
                        Absent
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Card>
      ) : (
        <Card title="Start a session">
          {classes.length === 0 ? (
            <EmptyState title="No class is assigned to you">
              An administrator assigns classes. Once one is on your list you can
              open a session from here.
            </EmptyState>
          ) : (
            <>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className={label} htmlFor="session-class">
                    Class
                  </label>
                  <select
                    id="session-class"
                    value={classId}
                    onChange={(event) => setClassId(event.target.value)}
                    className={field}
                  >
                    {classes.map((klass) => (
                      <option key={klass.id} value={klass.id}>
                        {klass.code} — {klass.name} ({klass.students} students)
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={label} htmlFor="session-topic">
                    Topic
                  </label>
                  <input
                    id="session-topic"
                    value={topic}
                    onChange={(event) => setTopic(event.target.value)}
                    placeholder="e.g. Requirements engineering"
                    className={field}
                  />
                </div>
              </div>

              <label className="mt-3 flex items-start gap-2.5 rounded-lg border border-[#e5e7eb] bg-[#f8fafc] px-3 py-2.5">
                <input
                  type="checkbox"
                  checked={shareLocation}
                  onChange={(event) => setShareLocation(event.target.checked)}
                  className="mt-0.5 h-3.5 w-3.5 accent-[#1d4ed8]"
                />
                <span className="text-[11.5px] leading-relaxed text-[#475569]">
                  Save this device&apos;s location as the classroom point.
                  Students inside 150 m are verified; anyone outside is marked
                  for review, never rejected automatically.
                </span>
              </label>

              <div className="mt-3 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => void start()}
                  disabled={busy}
                  className={primaryButton}
                >
                  {busy ? "Opening…" : "Open session"}
                </button>
                <p className="text-[11px] text-[#64748b]">
                  The code is generated in this browser and changes every 30
                  seconds.
                </p>
              </div>
            </>
          )}
        </Card>
      )}
    </div>
  );
}
