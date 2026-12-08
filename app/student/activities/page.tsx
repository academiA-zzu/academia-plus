import { requireRole } from "@/lib/auth";
import { Badge, Card, EmptyState, StudentShell } from "@/components/StudentShell";
import { Stat } from "@/components/ui";
import { ActionButton } from "@/components/StaffForms";
import { ActivityForm } from "./ActivityForm";
import { deleteActivity } from "./actions";

/**
 * The student's activity record.
 *
 * An activity is pending until a teacher verifies it. Evidence is uploaded to
 * the same private bucket as leave evidence; the teacher opens it through a
 * one-minute signed URL, never a public link.
 */
export default async function StudentActivitiesPage() {
  const { supabase, user, profile } = await requireRole("student");

  const [{ data: activities }, { data: documentRows }] = await Promise.all([
    supabase
      .from("activities")
      .select(
        "id, title, category, role_in_event, activity_date, description, evidence_path, verified_at, verified_by, created_at",
      )
      .eq("student_id", user.id)
      .order("activity_date", { ascending: false, nullsFirst: false })
      .order("created_at", { ascending: false }),
    supabase
      .from("documents")
      .select("id, ai_extract")
      .eq("owner_id", user.id)
      .not("ai_extract", "is", null),
  ]);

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

  const rows = (activities ?? []) as {
    id: string;
    title: string;
    category: string;
    role_in_event: string | null;
    activity_date: string | null;
    description: string | null;
    evidence_path: string | null;
    verified_at: string | null;
    created_at: string;
  }[];

  const verified = rows.filter((row) => row.verified_at);

  return (
    <StudentShell
      profile={profile}
      current="/student/activities"
      title="Activities & achievements"
      subtitle="Competitions, workshops and departmental events. A teacher verifies each record before it counts."
    >
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Records" value={rows.length} />
        <Stat
          label="Verified"
          value={verified.length}
          tone={verified.length > 0 ? "good" : "info"}
        />
        <Stat
          label="Pending"
          value={rows.length - verified.length}
          tone={rows.length - verified.length > 0 ? "warn" : "good"}
        />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1.25fr_1fr]">
        <Card title="Your record">
          {rows.length === 0 ? (
            <EmptyState title="No activity yet">
              Add a competition, workshop or departmental event on the right.
              A teacher verifies it; until then it shows as pending.
            </EmptyState>
          ) : (
            <ul className="divide-y divide-[#f1f5f9]">
              {rows.map((row) => {
                const documentId = evidenceByActivity.get(row.id);
                return (
                  <li key={row.id} className="py-3.5">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge tone={row.verified_at ? "good" : "warn"}>
                            {row.verified_at ? "Verified" : "Pending"}
                          </Badge>
                          <Badge tone="neutral">
                            {row.category === "academic"
                              ? "Academic"
                              : "Co-curricular"}
                          </Badge>
                          {row.activity_date ? (
                            <span className="tabular text-[10.5px] text-[#64748b]">
                              {row.activity_date}
                            </span>
                          ) : null}
                        </div>
                        <p className="mt-1 text-[13px] font-semibold text-[#0f172a]">
                          {row.title}
                        </p>
                        {row.role_in_event ? (
                          <p className="text-[11px] text-[#64748b]">
                            {row.role_in_event}
                          </p>
                        ) : null}
                        {row.description ? (
                          <p className="mt-1 whitespace-pre-line text-[11.5px] leading-relaxed text-[#475569]">
                            {row.description}
                          </p>
                        ) : null}
                        {documentId ? (
                          <a
                            href={`/student/documents/${documentId}`}
                            target="_blank"
                            rel="noreferrer"
                            className="mt-1.5 inline-block text-[10.5px] font-medium text-[#1d4ed8] underline decoration-[#bfdbfe] underline-offset-2"
                          >
                            Open evidence
                          </a>
                        ) : row.evidence_path ? (
                          <p className="mt-1.5 text-[10.5px] text-[#64748b]">
                            Evidence attached
                          </p>
                        ) : null}
                      </div>
                      {!row.verified_at ? (
                        <ActionButton
                          action={deleteActivity}
                          label="Withdraw"
                          tone="danger"
                          confirm="Withdraw this pending activity?"
                          hidden={{ id: row.id }}
                        />
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <Card title="Add an activity">
          <ActivityForm />
          <p className="mt-3 text-[10.5px] leading-relaxed text-[#64748b]">
            The evidence file is checked for type, size and duplicates. The
            system raises reasons for a teacher to read; it never approves the
            record itself.
          </p>
        </Card>
      </div>
    </StudentShell>
  );
}
