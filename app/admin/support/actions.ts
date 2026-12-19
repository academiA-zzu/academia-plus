"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { recordAudit } from "@/lib/staff";

export type ReplyState = { ok: boolean; message: string };

export async function saveCannedReply(
  formData: FormData,
): Promise<ReplyState> {
  const { supabase, user } = await requireRole("admin");
  const title = String(formData.get("title") ?? "").trim();
  const body = String(formData.get("body") ?? "").trim();

  if (title.length < 2 || title.length > 80) {
    return { ok: false, message: "Give the reply a short title (2–80 characters)." };
  }
  if (body.length < 2 || body.length > 2000) {
    return { ok: false, message: "The reply text must be 2–2000 characters." };
  }

  const { data, error } = await supabase
    .from("support_canned_replies")
    .insert({ title, body, created_by: user.id })
    .select("id")
    .single();

  if (error || !data) {
    return {
      ok: false,
      message: /relation|schema cache|does not exist/i.test(error?.message ?? "")
        ? "Run db/admin-operations.sql in Supabase to create the canned replies table."
        : (error?.message ?? "Could not save the canned reply."),
    };
  }

  await recordAudit(supabase, user.id, "create", "support_canned_replies", data.id, {
    title,
  });
  revalidatePath("/admin/support");
  return { ok: true, message: "Canned reply saved." };
}

export async function deleteCannedReply(
  formData: FormData,
): Promise<ReplyState> {
  const { supabase, user } = await requireRole("admin");
  const id = String(formData.get("id") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    return { ok: false, message: "No canned reply selected." };
  }

  const { error } = await supabase
    .from("support_canned_replies")
    .delete()
    .eq("id", id);
  if (error) return { ok: false, message: error.message };

  await recordAudit(supabase, user.id, "delete", "support_canned_replies", id, {});
  revalidatePath("/admin/support");
  return { ok: true, message: "Canned reply deleted." };
}
