import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { StaffShell } from "@/components/StaffShell";
import { Badge, Card, EmptyState, Stat } from "@/components/ui";
import { adminGroups, adminLinks } from "@/lib/staff-nav";
import { formatDay, formatStamp } from "@/lib/staff";

type LeaveRow = {
  id: string;
  class_id: string | null;
  type: string;
  from_date: string;
  to_date: string;
  status: string;
  created_at: string;
  profiles: {
    full_name: string | null;
    email: string;
    student_no: string | null;
  } | null;
  classes: { code: string; name: string } | null;
};

const statusTone = {
  pending: "warn",
  approved: "good",
  rejected: "bad",
  needs_info: "info",
} as const;

export default async function AdminLeavePage() {
  const { supabase, profile } = await requireRole("admin");

  const { data, error } = await supabase
    .from("leave_requests")
    .select(
      "id, class_id, type, from_date, to_date, status, created_at, profiles!leave_requests_student_id_fkey(full_name, email, student_no), classes(code, name)",
    )
    .order("created_at", { ascending: false })
    .limit(200);

  const rows = (data ?? []) as unknown as LeaveRow[];
  const pending = rows.filter((row) => row.status === "pending");
  const decided = rows.length - pending.length;

  return (
    <StaffShell
      profile={profile}
      area="Administration"
      links={adminLinks}
      groups={adminGroups}
      title="Leave overview"
      subtitle="Read-only campus view of leave requests and their status. Decisions remain with the teacher of the student's class."
      current="/admin/leave"
      badge="Administrator"
    >
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Requests shown" value={rows.length} hint="Newest 200" />
        <Stat
          label="Pending"
          value={pending.length}
          tone={pending.length > 0 ? "warn" : "good"}
          hint="Waiting for a teacher"
        />
        <Stat label="Decided" value={decided} />
        <Stat
          label="All-class requests"
          value={rows.filter((row) => !row.class_id).length}
          hint="Not tied to one class"
        />
      </div>

      <div className="mt-5">
        <Card title="Leave requests">
          {error ? (
            <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[12px] text-amber-900">
              Could not load leave requests: {error.message}
            </p>
          ) : rows.length === 0 ? (
            <EmptyState title="No leave request yet">
              When a student submits leave, its dates, class and decision status
              appear here for oversight. The reason and attachments stay with
              the teacher who decides the request.
            </EmptyState>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-[#e5e7eb]">
                    {[
                      "Student",
                      "Class",
                      "Type",
                      "Dates",
                      "Status",
                      "Submitted",
                    ].map((heading) => (
                      <th
                        key={heading}
                        className="py-2 pr-3 text-[10.5px] font-semibold uppercase tracking-wider text-[#64748b]"
                      >
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr
                      key={row.id}
                      className="border-b border-[#f1f5f9] align-top last:border-0"
                    >
                      <td className="py-2.5 pr-3">
                        <span className="text-[11.5px] font-medium text-[#1e293b]">
                          {row.profiles?.full_name ?? "Student"}
                        </span>
                        <p className="text-[10.5px] text-[#64748b]">
                          {row.profiles?.student_no ?? row.profiles?.email}
                        </p>
                      </td>
                      <td className="py-2.5 pr-3 text-[11px] text-[#475569]">
                        {row.classes ? (
                          <Link
                            href={
                              row.class_id
                                ? `/admin/classes/${row.class_id}`
                                : "/admin/classes"
                            }
                            className="hover:text-[#1d4ed8] hover:underline"
                          >
                            {row.classes.code} · {row.classes.name}
                          </Link>
                        ) : (
                          "All classes"
                        )}
                      </td>
                      <td className="py-2.5 pr-3">
                        <Badge tone="neutral">{row.type}</Badge>
                      </td>
                      <td className="tabular py-2.5 pr-3 text-[10.5px] text-[#475569]">
                        {formatDay(row.from_date)} → {formatDay(row.to_date)}
                      </td>
                      <td className="py-2.5 pr-3">
                        <Badge
                          tone={
                            statusTone[row.status as keyof typeof statusTone] ??
                            "neutral"
                          }
                        >
                          {row.status.replace("_", " ")}
                        </Badge>
                      </td>
                      <td className="tabular py-2.5 text-[10.5px] text-[#64748b]">
                        {formatStamp(row.created_at)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>

      <p className="mt-4 text-[11px] leading-relaxed text-[#64748b]">
        This overview intentionally omits leave reasons, medical details, phone
        numbers and attached documents. Teachers review the full request and
        evidence in the faculty workspace.
      </p>
    </StaffShell>
  );
}
