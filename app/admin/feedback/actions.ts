"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { recordAudit } from "@/lib/staff";

export type TriageState = { ok: boolean; message: string };

const STATUSES = ["open", "reviewing", "resolved", "closed"] as const;

export async function updateFeedbackStatus(
  formData: FormData,
): Promise<TriageState> {
  const { supabase, user } = await requireRole("admin");
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "");
  const adminNote = String(formData.get("admin_note") ?? "").trim();

  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    return { ok: false, message: "No feedback selected." };
  }
  if (!STATUSES.includes(status as (typeof STATUSES)[number])) {
    return { ok: false, message: "Choose a valid triage status." };
  }
  if (adminNote.length > 1000) {
    return { ok: false, message: "Admin note must be at most 1000 characters." };
  }

  const { error } = await supabase
    .from("feedback_reports")
    .update({
      status,
      admin_note: adminNote || null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);

  if (error) return { ok: false, message: error.message };

  await recordAudit(supabase, user.id, "update", "feedback_reports", id, {
    status,
    admin_note_present: Boolean(adminNote),
  });
  revalidatePath("/admin/feedback");
  return { ok: true, message: "Triage saved." };
}
