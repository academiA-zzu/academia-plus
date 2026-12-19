"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { recordAudit } from "@/lib/staff";
import { universities } from "@/lib/universities";

export type TenantSettingsState = { ok: boolean; message: string };

export async function saveUniversitySettings(
  formData: FormData,
): Promise<TenantSettingsState> {
  const { supabase, user } = await requireRole("admin");
  const slug = String(formData.get("slug") ?? "").trim();
  const timezone = String(formData.get("timezone") ?? "").trim();
  const semesterLabel = String(formData.get("semester_label") ?? "").trim();
  const supportNote = String(formData.get("support_note") ?? "").trim();

  const university = universities.find((entry) => entry.slug === slug);
  if (!university) {
    return { ok: false, message: "Unknown university." };
  }
  if (timezone.length < 2 || timezone.length > 60) {
    return {
      ok: false,
      message: "Timezone must be 2–60 characters (for example Asia/Shanghai).",
    };
  }
  if (semesterLabel.length > 80) {
    return { ok: false, message: "Semester label must be at most 80 characters." };
  }
  if (supportNote.length > 500) {
    return { ok: false, message: "Support note must be at most 500 characters." };
  }

  const { error } = await supabase
    .from("university_settings")
    .upsert(
      {
        university_slug: slug,
        timezone,
        semester_label: semesterLabel || null,
        support_note: supportNote || null,
        updated_by: user.id,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "university_slug" },
    );

  if (error) {
    return {
      ok: false,
      message: /relation|schema cache|does not exist/i.test(error.message)
        ? "Run db/admin-operations.sql in Supabase first to create university_settings."
        : error.message,
    };
  }

  await recordAudit(supabase, user.id, "update", "university_settings", null, {
    university_slug: slug,
    timezone,
    semester_label: semesterLabel || null,
    support_note_present: Boolean(supportNote),
  });

  revalidatePath("/admin/universities");
  revalidatePath(`/admin/universities/${slug}`);
  return { ok: true, message: "Tenant display settings saved." };
}
