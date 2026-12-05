import { requireRole } from "@/lib/auth";
import { pdfResponse } from "@/lib/pdf";

/** Live marksheet. Empty results are stated honestly, never filled in. */
export async function GET() {
  const { supabase, user, profile } = await requireRole("student");

  const { data: results } = await supabase
    .from("results")
    .select("semester, course_code, course_name, credit, score, grade")
    .eq("student_id", user.id)
    .order("semester")
    .order("course_code");

  const lines = [
    `${profile.full_name ?? "Student"} · ${profile.student_no ?? "No ID"}`,
    `${profile.university ?? "University"} · ${profile.department ?? ""}`,
    "",
  ];

  if (!results || results.length === 0) {
    lines.push(
      "No published results are available for this student yet.",
      "This marksheet is generated from the live record and will list",
      "courses automatically once the university publishes results.",
    );
  } else {
    for (const r of results) {
      lines.push(
        `${r.semester} | ${r.course_code} | ${r.course_name} | Credit ${r.credit ?? "-"} | Score ${r.score ?? "-"} | Grade ${r.grade ?? "-"}`,
      );
    }
  }

  lines.push(
    "",
    `Issued on: ${new Date().toLocaleDateString("en-GB", { timeZone: "Asia/Shanghai" })}`,
    "Generated electronically by AcademiA+ from the live student record.",
  );

  return pdfResponse(
    `marksheet-${profile.student_no ?? "student"}.pdf`,
    "Student Marksheet",
    lines,
  );
}
