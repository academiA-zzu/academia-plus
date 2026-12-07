"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";

/**
 * Clears the teacher's own alert list.
 *
 * Only rows that belong to the signed-in person are touched, and only the
 * `is_read` flag changes: the notification itself stays as the record of what
 * was sent.
 */
export async function markAllFacultyRead() {
  const { supabase, user } = await requireRole("faculty");

  const { error } = await supabase
    .from("notifications")
    .update({ is_read: true })
    .eq("user_id", user.id)
    .eq("is_read", false);

  if (error) return { ok: false, message: error.message };

  revalidatePath("/faculty");
  return { ok: true, message: "All read." };
}
