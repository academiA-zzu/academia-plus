import { requireRole } from "@/lib/auth";
import { Card, EmptyState, StudentShell } from "@/components/StudentShell";

export default async function CoursePlanPage() {
  const { supabase, profile } = await requireRole("student");
  const { data: plan, error } = await supabase
    .from("course_plan")
    .select("semester, course_code, course_name, credit, prerequisite")
    .eq("university", profile.university ?? "")
    .eq("department", profile.department ?? "")
    .order("semester")
    .order("course_code");

  return (
    <StudentShell
      profile={profile}
      current="/student/course-plan"
      title="Course plan"
      subtitle={`${profile.university ?? "Your university"} · ${profile.department ?? "department"}`}
    >
      <Card title="Semester plan">
        {error || !plan || plan.length === 0 ? (
          <EmptyState title="No course plan published">
            The plan needs the official semester course list for your
            department. It is not filled with guessed courses. [need from NK]
          </EmptyState>
        ) : (
          <ul className="divide-y divide-slate-100">
            {plan.map((course) => (
              <li
                key={`${course.semester}-${course.course_code}`}
                className="py-2 text-sm"
              >
                <p className="font-medium">
                  {course.course_code} · {course.course_name}
                </p>
                <p className="text-xs text-slate-500">
                  {course.semester}
                  {course.credit ? ` · ${course.credit} credits` : ""}
                  {course.prerequisite
                    ? ` · Prerequisite: ${course.prerequisite}`
                    : ""}
                </p>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </StudentShell>
  );
}
