import { requireRole } from "@/lib/auth";
import { pdfResponse } from "@/lib/pdf";
import { formatPercent } from "@/lib/percent";

/** Live enrolment certificate, generated from the signed-in student's record. */
export async function GET() {
  const { supabase, user, profile } = await requireRole("student");

  const { data: stats } = await supabase
    .from("attendance_stats")
    .select("sessions_held, sessions_attended, percentage")
    .eq("student_id", user.id)
    .maybeSingle();

  return pdfResponse(
    `enrolment-certificate-${profile.student_no ?? "student"}.pdf`,
    "Enrolment Certificate",
    [
      `${profile.university ?? "University"}`,
      "Smart Campus Student Support System - AcademiA+",
      "",
      "This is to certify that",
      `    ${profile.full_name ?? "Student"}`,
      `Student ID: ${profile.student_no ?? "Not assigned"}`,
      `Department: ${profile.department ?? "Not assigned"}`,
      `University: ${profile.university ?? "Not assigned"}`,
      `Email: ${user.email ?? ""}`,
      "",
      "is an active student account on AcademiA+.",
      "",
      stats?.percentage != null
        ? `Attendance record: ${formatPercent(stats.percentage)}% (${stats.sessions_attended} of ${stats.sessions_held} sessions)`
        : "Attendance record: no sessions recorded yet.",
      "",
      `Issued on: ${new Date().toLocaleDateString("en-GB", { timeZone: "Asia/Shanghai" })}`,
      "Generated electronically by AcademiA+ from the live student record.",
    ],
  );
}
