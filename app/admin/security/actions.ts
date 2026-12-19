"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { recordAudit } from "@/lib/staff";

export type SecurityState = { ok: boolean; message: string };

function cleanBucket(value: string) {
  return value.startsWith("login:") && value.length <= 200 ? value : null;
}

export async function clearLoginLockout(
  formData: FormData,
): Promise<SecurityState> {
  const { supabase, user } = await requireRole("admin");
  const bucket = cleanBucket(String(formData.get("bucket_key") ?? ""));
  if (!bucket) return { ok: false, message: "No login bucket selected." };

  const admin = createAdminClient();
  if (!admin) {
    return {
      ok: false,
      message: "Service role key is not configured on this server.",
    };
  }

  const { error } = await admin
    .from("rate_limit_events")
    .delete()
    .eq("bucket_key", bucket);
  if (error) return { ok: false, message: error.message };

  await recordAudit(supabase, user.id, "delete", "rate_limit_events", null, {
    bucket_key: bucket,
    reason: "admin cleared login lockout",
  });
  revalidatePath("/admin/security");
  return { ok: true, message: "Login attempts cleared for this identifier." };
}

export async function clearAllLoginLockouts(): Promise<SecurityState> {
  const { supabase, user } = await requireRole("admin");
  const admin = createAdminClient();
  if (!admin) {
    return {
      ok: false,
      message: "Service role key is not configured on this server.",
    };
  }

  const { error } = await admin
    .from("rate_limit_events")
    .delete()
    .like("bucket_key", "login:%");
  if (error) return { ok: false, message: error.message };

  await recordAudit(supabase, user.id, "delete", "rate_limit_events", null, {
    reason: "admin cleared all login lockouts",
  });
  revalidatePath("/admin/security");
  return { ok: true, message: "All login attempts in the limiter were cleared." };
}
