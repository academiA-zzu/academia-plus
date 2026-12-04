"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";

export async function markAllRead() {
  const { supabase, user } = await requireRole("student");
  await supabase
    .from("notifications")
    .update({ is_read: true })
    .eq("user_id", user.id)
    .eq("is_read", false);
  revalidatePath("/student/notifications");
  revalidatePath("/student");
}
