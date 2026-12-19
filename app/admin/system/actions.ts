"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { recordAudit } from "@/lib/staff";

export type SystemState = { ok: boolean; message: string };

export async function setMaintenanceMode(
  formData: FormData,
): Promise<SystemState> {
  const { supabase, user } = await requireRole("admin");
  const enabled = String(formData.get("maintenance_mode") ?? "") === "on";
  const message = String(formData.get("maintenance_message") ?? "").trim();

  if (enabled && (message.length < 5 || message.length > 500)) {
    return {
      ok: false,
      message: "Maintenance message must be 5–500 characters.",
    };
  }

  const now = new Date().toISOString();
  const payload: Record<string, unknown> = {
    id: true,
    maintenance_mode: enabled,
    updated_by: user.id,
    updated_at: now,
  };
  if (message) payload.maintenance_message = message;

  const { error } = await supabase
    .from("platform_settings")
    .upsert(payload, { onConflict: "id" });

  if (error) {
    return {
      ok: false,
      message: /relation|schema cache|does not exist|column/i.test(error.message)
        ? "Run db/admin-operations.sql in Supabase first to create platform_settings."
        : error.message,
    };
  }

  await recordAudit(supabase, user.id, "update", "platform_settings", null, {
    maintenance_mode: enabled,
    maintenance_message: message || undefined,
  });

  revalidatePath("/admin/system");
  revalidatePath("/maintenance");
  revalidatePath("/admin");
  return {
    ok: true,
    message: enabled
      ? "Maintenance mode is on. Non-admin accounts are held on the maintenance page; administrators keep access."
      : "Maintenance mode is off. All accounts can use the platform again.",
  };
}
