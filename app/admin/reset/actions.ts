"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";

const ACTIVITY_TABLES = [
  "messages",
  "notifications",
  "quiz_attempts",
  "leave_requests",
] as const;

/**
 * Clear demo activity before a presentation.
 *
 * Deliberately narrow: conversations, alerts, quiz attempts and leave requests
 * are removed, while accounts, classes, rosters, sessions, attendance, notices
 * and every document stay exactly as they are. Attendance is the record the
 * demo is built around, so it is never wiped by this button.
 */
export async function resetDemoActivity() {
  const { supabase } = await requireRole("admin");

  const results = [];
  for (const table of ACTIVITY_TABLES) {
    const { error } = await supabase
      .from(table)
      .delete()
      .neq("id", "00000000-0000-0000-0000-000000000000");
    results.push({ table, error: error?.message ?? null });
  }

  revalidatePath("/admin");
  return results;
}
