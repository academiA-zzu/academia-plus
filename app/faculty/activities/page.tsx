import { requireRole } from "@/lib/auth";
import { StaffShell } from "@/components/StaffShell";
import { Badge, Card, EmptyState, Stat } from "@/components/ui";
import { ActionForm } from "@/components/StaffForms";
import { facultyGroups, facultyLinks } from "@/lib/staff-nav";
import { formatDay, formatStamp, getFacultyClasses } from "@/lib/staff";
import { verifyActivity } from "./actions";

/**
 * The teacher's activity verification queue.
 *
 * Row Level Security already limits this list to students in the teacher's
 * classes. The evidence link goes through the signed-URL route, so the private
 * bucket path never appears in the page.
 */
export default async function FacultyActivitiesPage() {
  const { supabase, user, profile } = await requireRole("faculty");
  const classes = await getFacultyClasses(supabase, user.id);

  const { data: activityRows } = await supabase
    .from("activities")
    .select(
      "id, student_id, title, category, role_in_event, activity_date, description, verified_at, created_at",
    )
    .order("verified_at", { ascending: true, nullsFirst: true })
    .order("created_at", { ascending: false })
    .limit(100);

  const activities = (activityRows ?? []) as {
    id: string;
    student_id: string;
    title: string;
    category: string;
    role_in_event: string | null;
    activity_date: string | null;
    description: string | null;
    verified_at: string | null;
    created_at: string;
  }[];

  // Fetch the names in a second query instead of relying on an embedded join
  // constraint name. Profiles RLS allows a teacher to read students on their
  // own rosters, so this cannot widen access.
  const studentIds = [...new Set(activities.map((activity) => activity.student_id))];
  const { data: profileRows } = studentIds.length
    ? await supabase
        .from("profiles")
        .select("id, full_name, student_no, email")
        .in("id", studentIds)
    : { data: [] as Record<string, unknown>[] };

  const students = new Map(
    ((profileRows ?? []) as {
      id: string;
      full_name: string | null;
      student_no: string | null;
      email: string;
    }[]).map((row) => [row.id, row]),
  );

  const { data: documentRows } = activities.length
    ? await supabase
        .from("documents")
        .select("id, ai_extract")
        .not("ai_extract", "is", null)
    : { data: [] as { id: string; ai_extract: Record<string, unknown> | null }[] };

  const evidenceByActivity = new Map<string, string>();
  for (const row of (documentRows ?? []) as {
    id: string;
    ai_extract: Record<string, unknown> | null;
  }[]) {
    const activityId = row.ai_extract?.activity_id;
    if (typeof activityId === "string") {
      evidenceByActivity.set(activityId, row.id);
    }
  }

  const pending = activities.filter((activity) => !activity.verified_at);
  const verified = activities.filter((activity) => activity.verified_at);

  return (
    <StaffShell
      profile={profile}
      area="Faculty workspace"
      links={facultyLinks}
      groups={facultyGroups}
      title="Activities"
      subtitle="Competitions, workshops and departmental events submitted by your students."
      current="/faculty/activities"
      badge="Faculty"
    >
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat
          label="Waiting"
          value={pending.length}
          tone={pending.length > 0 ? "warn" : "good"}
          hint="Needs your check"
        />
        <Stat
          label="Verified"
          value={verified.length}
          hint="On the student's record"
        />
        <Stat label="Classes" value={classes.length} />
      </div>

      <div className="mt-5 space-y-5">
        <Card title="Waiting for verification">
          {pending.length === 0 ? (
            <EmptyState title="Nothing is waiting">
              When a student adds an activity for a class you teach, it appears
              here with its evidence and a Verify button.
            </EmptyState>
          ) : (
            <ul className="space-y-4">
              {pending.map((activity) => {
                const documentId = evidenceByActivity.get(activity.id);
                return (
                  <li
                    key={activity.id}
                    className="rounded-xl border border-[#e5e7eb] px-4 py-3.5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-[13px] font-semibold text-[#0f172a]">
                          {activity.title}
                        </p>
                        <p className="tabular text-[10.5px] text-[#64748b]">
                          {students.get(activity.student_id)?.full_name ??
                            "Student"}{" "}
                          ·{" "}
                          {students.get(activity.student_id)?.student_no ??
                            students.get(activity.student_id)?.email}{" "}
                          · {formatStamp(activity.created_at)}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge tone="neutral">
                          {activity.category === "academic"
                            ? "Academic"
                            : "Co-curricular"}
                        </Badge>
                        <Badge tone="warn">Pending</Badge>
                      </div>
                    </div>

                    <dl className="mt-2 grid gap-2 text-[11.5px] sm:grid-cols-2">
                      <div>
                        <dt className="text-[10px] uppercase tracking-wider text-[#64748b]">
                          Date
                        </dt>
                        <dd className="tabular font-medium text-[#334155]">
                          {activity.activity_date
                            ? formatDay(activity.activity_date)
                            : "Not stated"}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[10px] uppercase tracking-wider text-[#64748b]">
                          Role
                        </dt>
                        <dd className="font-medium text-[#334155]">
                          {activity.role_in_event ?? "Not stated"}
                        </dd>
                      </div>
                    </dl>

                    {activity.description ? (
                      <p className="mt-2 whitespace-pre-line rounded-lg bg-[#f8fafc] px-3 py-2.5 text-[12px] leading-relaxed text-[#334155]">
                        {activity.description}
                      </p>
                    ) : null}

                    <div className="mt-2 flex flex-wrap items-center gap-3">
                      {documentId ? (
                        <a
                          href={`/faculty/documents/${documentId}`}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[11px] font-medium text-[#1d4ed8] underline decoration-[#bfdbfe] underline-offset-2"
                        >
                          Open evidence
                        </a>
                      ) : (
                        <span className="text-[11px] text-[#64748b]">
                          No evidence file attached
                        </span>
                      )}
                    </div>

                    <div className="mt-3 border-t border-[#f1f5f9] pt-3">
                      <ActionForm
                        action={verifyActivity}
                        label="Verify this activity"
                        pendingLabel="Verifying…"
                        hidden={{ id: activity.id }}
                      >
                        <p className="text-[11px] leading-relaxed text-[#64748b]">
                          Verify only if you have seen the evidence. The record
                          then shows your name and the time.
                        </p>
                      </ActionForm>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <Card title="Verified record">
          {verified.length === 0 ? (
            <p className="text-[12px] leading-relaxed text-[#64748b]">
              No activity has been verified yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-[#e5e7eb]">
                    <th className="pb-2 pr-3 text-[10.5px] font-semibold uppercase tracking-wider text-[#64748b]">
                      Student
                    </th>
                    <th className="pb-2 pr-3 text-[10.5px] font-semibold uppercase tracking-wider text-[#64748b]">
                      Activity
                    </th>
                    <th className="pb-2 pr-3 text-[10.5px] font-semibold uppercase tracking-wider text-[#64748b]">
                      Date
                    </th>
                    <th className="pb-2 text-[10.5px] font-semibold uppercase tracking-wider text-[#64748b]">
                      Verified
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {verified.map((activity) => (
                    <tr
                      key={activity.id}
                      className="border-b border-[#f1f5f9] last:border-0"
                    >
                      <td className="py-2.5 pr-3">
                        <p className="text-[12px] font-medium text-[#1e293b]">
                          {students.get(activity.student_id)?.full_name ??
                            "Student"}
                        </p>
                        <p className="tabular text-[10px] text-[#64748b]">
                          {students.get(activity.student_id)?.student_no ??
                            "—"}
                        </p>
                      </td>
                      <td className="py-2.5 pr-3 text-[11.5px] text-[#475569]">
                        {activity.title}
                      </td>
                      <td className="tabular py-2.5 pr-3 text-[11px] text-[#475569]">
                        {activity.activity_date
                          ? formatDay(activity.activity_date)
                          : "—"}
                      </td>
                      <td className="tabular py-2.5 text-[11px] text-[#64748b]">
                        {formatStamp(activity.verified_at)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>
    </StaffShell>
  );
}
