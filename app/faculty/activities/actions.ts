"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { recordAudit } from "@/lib/staff";

export type ActivityActionState = { ok: boolean; message: string };

async function teachesStudent(
  supabase: Awaited<ReturnType<typeof requireRole>>["supabase"],
  facultyId: string,
  studentId: string,
) {
  const { data: memberships } = await supabase
    .from("class_members")
    .select("class_id")
    .eq("student_id", studentId);

  const classIds = (memberships ?? []).map((row) => row.class_id as string);
  if (classIds.length === 0) return false;

  const { data: owned } = await supabase
    .from("classes")
    .select("id")
    .eq("faculty_id", facultyId)
    .in("id", classIds)
    .limit(1)
    .maybeSingle();

  return Boolean(owned);
}

/**
 * Verifies one activity. The teacher's name and the time are stored, and the
 * student gets an alert. Verification means "I have seen evidence for this",
 * not that the system has authenticated the certificate.
 */
export async function verifyActivity(
  formData: FormData,
): Promise<ActivityActionState> {
  const { supabase, user } = await requireRole("faculty");
  const id = String(formData.get("id") ?? "");

  const { data: activity } = await supabase
    .from("activities")
    .select("id, student_id, title, verified_at")
    .eq("id", id)
    .maybeSingle();

  if (!activity) {
    return { ok: false, message: "That activity does not exist." };
  }
  if (!(await teachesStudent(supabase, user.id, activity.student_id as string))) {
    return {
      ok: false,
      message: "That student is not in a class you teach.",
    };
  }
  if (activity.verified_at) {
    return { ok: false, message: "That activity is already verified." };
  }

  const { error } = await supabase
    .from("activities")
    .update({
      verified_by: user.id,
      verified_at: new Date().toISOString(),
    })
    .eq("id", id);

  if (error) return { ok: false, message: error.message };

  try {
    await supabase.from("notifications").insert({
      user_id: activity.student_id,
      kind: "activity",
      title: "Activity verified",
      body: `${activity.title} now appears as a verified record.`,
      link: "/student/activities",
    });
  } catch {
    // The verification is stored; the alert is a convenience.
  }

  await recordAudit(supabase, user.id, "update", "activities", id, {
    student: activity.student_id,
    verified: true,
  });

  revalidatePath("/faculty/activities");
  revalidatePath("/student/activities");
  revalidatePath("/student");
  return { ok: true, message: "Verified. The student can see it now." };
}
