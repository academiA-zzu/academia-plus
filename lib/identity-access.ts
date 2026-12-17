import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * True only when this faculty member teaches a class whose roster includes the
 * student.
 *
 * Identity documents are outside administrator access and students cannot edit
 * them, so every read or write of a student's profile and visa details passes
 * through this check on the server before the service-role client is touched.
 */
export async function facultyTeachesStudent(
  supabase: SupabaseClient,
  facultyId: string,
  studentId: string,
): Promise<boolean> {
  if (!facultyId || !studentId) return false;

  const { data: classes } = await supabase
    .from("classes")
    .select("id")
    .eq("faculty_id", facultyId);

  const classIds = (classes ?? []).map((row) => row.id as string);
  if (classIds.length === 0) return false;

  const { data: membership } = await supabase
    .from("class_members")
    .select("class_id")
    .in("class_id", classIds)
    .eq("student_id", studentId)
    .limit(1);

  return Boolean(membership && membership.length > 0);
}
