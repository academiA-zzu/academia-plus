import { requireRole } from "@/lib/auth";
import { Card, EmptyState, StudentShell } from "@/components/StudentShell";

export default async function ResultsPage() {
  const { supabase, user, profile } = await requireRole("student");
  const { data: results, error } = await supabase
    .from("results")
    .select("semester, course_code, course_name, credit, score, grade")
    .eq("student_id", user.id)
    .order("semester")
    .order("course_code");

  return (
    <StudentShell
      profile={profile}
      current="/student/results"
      title="Results"
      subtitle="Published semester results. Nothing is shown until the university supplies the data."
    >
      <Card title="Published results">
        {error || !results || results.length === 0 ? (
          <EmptyState title="No results published yet">
            Results are not invented here. They will appear after your
            university provides the official records. [need from NK]
          </EmptyState>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs uppercase text-slate-500">
                <th className="py-2">Course</th>
                <th>Credit</th>
                <th>Score</th>
                <th>Grade</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {results.map((r) => (
                <tr key={`${r.semester}-${r.course_code}`}>
                  <td className="py-2">
                    <p className="font-medium">{r.course_name}</p>
                    <p className="text-xs text-slate-500">
                      {r.course_code} · {r.semester}
                    </p>
                  </td>
                  <td>{r.credit ?? "—"}</td>
                  <td>{r.score ?? "—"}</td>
                  <td>{r.grade ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </StudentShell>
  );
}
