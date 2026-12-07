import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { StaffShell } from "@/components/StaffShell";
import { Badge, Card, EmptyState, Stat } from "@/components/ui";
import { ActionButton } from "@/components/StaffForms";
import { facultyGroups, facultyLinks } from "@/lib/staff-nav";
import { getSessionAttendance, summarise } from "@/lib/attendance";
import { formatDay, formatStamp } from "@/lib/staff";
import { markStudentForm } from "../../actions";

const STATUSES = ["present", "late", "absent", "excused"] as const;

/**
 * Closed-session review (FA-5). The live console disappears when a session
 * closes; this page is where a teacher checks the record afterwards and makes
 * a correction. Every correction goes through `markStudentForm`, which writes
 * the same audited `markStudent` action the live console uses.
 */
export default async function SessionReviewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { supabase, user, profile } = await requireRole("faculty");

  const { data: sessionRow } = await supabase
    .from("sessions")
    .select("id, class_id, topic, session_date, status, starts_at, ends_at, classes(code, name, faculty_id)")
    .eq("id", id)
    .maybeSingle();

  if (!sessionRow) notFound();

  const klass = sessionRow.classes as unknown as {
    code: string;
    name: string;
    faculty_id: string | null;
  } | null;

  if (!klass || klass.faculty_id !== user.id) {
    notFound();
  }

  const { session, rows } = await getSessionAttendance(supabase, id);
  if (!session) notFound();

  const totals = summarise(rows);

  const { data: flagData } = await supabase
    .from("attendance_flags")
    .select("student_id, flag_type, detail, created_at")
    .eq("session_id", id)
    .order("created_at", { ascending: false });

  const flags = (flagData ?? []) as {
    student_id: string | null;
    flag_type: string;
    detail: Record<string, unknown> | null;
    created_at: string;
  }[];

  const nameOf = (studentId: string | null) =>
    rows.find((row) => row.student_id === studentId)?.full_name ??
    rows.find((row) => row.student_id === studentId)?.email ??
    "A student";

  return (
    <StaffShell
      profile={profile}
      area="Faculty workspace"
      links={facultyLinks}
      groups={facultyGroups}
      title={session.topic ?? "Class session"}
      subtitle={`${klass.code} · ${formatDay(session.session_date)} · ${session.status}`}
      current="/faculty/attendance"
      badge={klass.code}
    >
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Link
          href="/faculty/attendance"
          className="text-[11.5px] font-medium text-[#64748b] hover:text-[#1d4ed8]"
        >
          ← Attendance console
        </Link>
        <span className="text-[#cbd5e1]">/</span>
        <span className="tabular text-[11.5px] text-[#8a94a3]">
          {formatDay(session.session_date)}
        </span>
        <Badge tone={session.status === "open" ? "good" : "neutral"}>
          {session.status}
        </Badge>
        {session.checkin_closes_at ? (
          <span className="text-[10.5px] text-[#8a94a3]">
            Check-in closed {formatStamp(session.checkin_closes_at)}
          </span>
        ) : null}
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <Stat label="On roster" value={totals.total} />
        <Stat label="Present or late" value={totals.present} tone="good" />
        <Stat label="Absent" value={totals.absent} tone={totals.absent > 0 ? "bad" : "neutral"} />
        <Stat label="Excused" value={totals.excused} tone="info" />
        <Stat
          label="Unmarked"
          value={totals.unmarked}
          tone={totals.unmarked > 0 ? "warn" : "neutral"}
        />
      </div>

      {flags.length > 0 ? (
        <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3">
          <p className="text-[12px] font-semibold text-amber-900">
            {flags.length} flag{flags.length === 1 ? "" : "s"} on this session
          </p>
          <ul className="mt-1.5 space-y-1">
            {flags.map((flag, index) => (
              <li
                key={`${flag.student_id ?? "unknown"}-${flag.created_at}-${index}`}
                className="text-[11px] leading-relaxed text-amber-900"
              >
                {nameOf(flag.student_id)} ·{" "}
                {flag.flag_type === "same_device"
                  ? "the same device marked more than one student"
                  : flag.flag_type === "outside_geofence"
                    ? "checked in outside the 150 m fence"
                    : flag.flag_type}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="mt-5">
        <Card
          title="Roster and corrections"
          action={
            <span className="text-[10.5px] text-[#8a94a3]">
              Every correction is written to audit_log
            </span>
          }
          bodyClassName="overflow-x-auto"
        >
          {rows.length === 0 ? (
            <EmptyState title="Nobody was on the roster">
              This class had no students when the session was held.
            </EmptyState>
          ) : (
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-[#e5e7eb]">
                  <th className="pb-2 pr-3 text-[10.5px] font-semibold uppercase tracking-wider text-[#8a94a3]">
                    Student
                  </th>
                  <th className="pb-2 pr-3 text-[10.5px] font-semibold uppercase tracking-wider text-[#8a94a3]">
                    Mark
                  </th>
                  <th className="pb-2 pr-3 text-[10.5px] font-semibold uppercase tracking-wider text-[#8a94a3]">
                    Proof
                  </th>
                  <th className="pb-2 text-right text-[10.5px] font-semibold uppercase tracking-wider text-[#8a94a3]">
                    Correct to
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => {
                  const present = row.status === "present" || row.status === "late";
                  const accent =
                    row.status === "present"
                      ? "text-emerald-700"
                      : row.status === "late"
                        ? "text-amber-800"
                        : row.status === "excused"
                          ? "text-[#1d4ed8]"
                          : row.status === "absent"
                            ? "text-red-700"
                            : "text-[#8a94a3]";
                  return (
                    <tr
                      key={row.student_id}
                      className="border-b border-[#f1f5f9] last:border-0"
                    >
                      <td className="py-2.5 pr-3">
                        <p className="text-[12.5px] font-medium text-[#1e293b]">
                          {row.full_name ?? row.email}
                        </p>
                        <p className="tabular text-[10.5px] text-[#8a94a3]">
                          {row.student_no ?? row.email}
                        </p>
                      </td>
                      <td className="py-2.5 pr-3">
                        <span className={`text-[11.5px] font-semibold capitalize ${accent}`}>
                          {row.status ?? "not marked"}
                        </span>
                        <p className="text-[10px] text-[#94a3b8]">
                          {row.method ?? "—"}
                          {row.marked_at ? ` · ${formatStamp(row.marked_at)}` : ""}
                        </p>
                      </td>
                      <td className="py-2.5 pr-3 text-[10.5px] text-[#64748b]">
                        {row.location_state ? (
                          <p>
                            {row.location_state}
                            {row.distance_metres !== null
                              ? ` · ${row.distance_metres} m`
                              : ""}
                          </p>
                        ) : (
                          <p>location not requested</p>
                        )}
                        {row.device_hash ? (
                          <p className="tabular text-[9.5px] text-[#94a3b8]">
                            device {row.device_hash.slice(0, 8)}…
                          </p>
                        ) : null}
                        {row.ip_address ? (
                          <p className="tabular text-[9.5px] text-[#94a3b8]">
                            {row.ip_address}
                          </p>
                        ) : null}
                      </td>
                      <td className="py-2.5 text-right">
                        <div className="flex flex-wrap justify-end gap-1">
                          {STATUSES.map((status) => (
                            <ActionButton
                              key={status}
                              action={markStudentForm}
                              label={
                                status === "present"
                                  ? "Present"
                                  : status === "late"
                                    ? "Late"
                                    : status === "absent"
                                      ? "Absent"
                                      : "Excused"
                              }
                              pendingLabel="…"
                              tone={
                                status === "present"
                                  ? "primary"
                                  : status === "absent"
                                    ? "danger"
                                    : "quiet"
                              }
                              hidden={{
                                session_id: session.id,
                                student_id: row.student_id,
                                status,
                              }}
                            />
                          ))}
                        </div>
                        {present ? (
                          <span className="mt-1 block text-[9.5px] text-[#94a3b8]">
                            attended
                          </span>
                        ) : null}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </Card>
      </div>
    </StaffShell>
  );
}
