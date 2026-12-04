"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";

export async function markNoticeRead(noticeId: string) {
  const { supabase, user } = await requireRole("student");
  await supabase
    .from("notice_reads")
    .upsert({ notice_id: noticeId, student_id: user.id });
  revalidatePath("/student/notices");
  revalidatePath("/student");
}
