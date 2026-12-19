"use server";

import { revalidatePath } from "next/cache";
import { getSessionProfile } from "@/lib/auth";
import { recordAudit } from "@/lib/staff";

export type FeedbackState = { ok: boolean; message: string };

const CATEGORIES = ["bug", "idea", "other"] as const;

export async function submitFeedback(
  formData: FormData,
): Promise<FeedbackState> {
  const { supabase, user } = await getSessionProfile();
  if (!user) return { ok: false, message: "Sign in first." };

  const category = String(formData.get("category") ?? "bug");
  const subject = String(formData.get("subject") ?? "").trim();
  const body = String(formData.get("body") ?? "").trim();
  const pagePath = String(formData.get("page_path") ?? "").trim();

  if (!CATEGORIES.includes(category as (typeof CATEGORIES)[number])) {
    return { ok: false, message: "Choose bug, idea or other." };
  }
  if (subject.length < 3 || subject.length > 140) {
    return { ok: false, message: "Subject must be 3–140 characters." };
  }
  if (body.length < 5 || body.length > 2000) {
    return { ok: false, message: "Describe it in 5–2000 characters." };
  }
  if (pagePath.length > 300) {
    return { ok: false, message: "Page path is too long." };
  }

  const { data, error } = await supabase
    .from("feedback_reports")
    .insert({
      user_id: user.id,
      category,
      subject,
      body,
      page_path: pagePath || null,
    })
    .select("id")
    .single();

  if (error || !data) {
    return {
      ok: false,
      message: /relation|schema cache|does not exist|column/i.test(
        error?.message ?? "",
      )
        ? "Feedback is not enabled yet. Run db/admin-operations.sql in Supabase, then try again."
        : (error?.message ?? "Could not send feedback."),
    };
  }

  await recordAudit(supabase, user.id, "create", "feedback_reports", data.id, {
    category,
    subject,
  });
  revalidatePath("/feedback");
  revalidatePath("/admin/feedback");
  return {
    ok: true,
    message: "Feedback sent to the platform team. You can track its status below.",
  };
}
