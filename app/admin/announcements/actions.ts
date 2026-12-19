"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { recordAudit } from "@/lib/staff";
import { universities } from "@/lib/universities";

export type BroadcastState = { ok: boolean; message: string };

const ROLES = ["student", "faculty", "admin"] as const;

export async function sendBroadcast(
  formData: FormData,
): Promise<BroadcastState> {
  const { supabase, user, profile } = await requireRole("admin");
  const title = String(formData.get("title") ?? "").trim();
  const body = String(formData.get("body") ?? "").trim();
  const roleValue = String(formData.get("audience_role") ?? "").trim();
  const universityValue = String(
    formData.get("audience_university") ?? "",
  ).trim();

  if (title.length < 2 || title.length > 120) {
    return { ok: false, message: "Title must be 2–120 characters." };
  }
  if (body.length < 2 || body.length > 1000) {
    return { ok: false, message: "Message must be 2–1000 characters." };
  }
  if (roleValue && !ROLES.includes(roleValue as (typeof ROLES)[number])) {
    return { ok: false, message: "Choose a valid audience role." };
  }
  if (
    universityValue &&
    !universities.some((entry) => entry.name === universityValue)
  ) {
    return { ok: false, message: "Choose a valid audience university." };
  }

  // Confirm the history table is migrated before sending any notification, so
  // a missing migration cannot deliver a broadcast without a record.
  const { error: probeError } = await supabase
    .from("broadcasts")
    .select("id", { head: true, count: "exact" })
    .limit(1);
  if (probeError) {
    return {
      ok: false,
      message:
        "Run db/admin-operations.sql in Supabase first to enable broadcast history.",
    };
  }

  const audienceRole = roleValue || null;
  const audienceUniversity = universityValue || null;

  const targetIds: { id: string; role: string }[] = [];
  const pageSize = 500;
  for (let from = 0; from < 20_000; from += pageSize) {
    let query = supabase
      .from("profiles")
      .select("id, role")
      .eq("is_active", true)
      .order("id")
      .range(from, from + pageSize - 1);
    if (audienceRole) query = query.eq("role", audienceRole);
    if (audienceUniversity) query = query.eq("university", audienceUniversity);
    const { data, error } = await query;
    if (error) return { ok: false, message: error.message };
    const chunk = (data ?? []) as { id: string; role: string }[];
    targetIds.push(...chunk);
    if (chunk.length < pageSize) break;
  }

  if (targetIds.length === 0) {
    return {
      ok: false,
      message: "No active account matches that audience. Nothing was sent.",
    };
  }

  let delivered = 0;
  for (let index = 0; index < targetIds.length; index += 200) {
    const batch = targetIds
      .slice(index, index + 200)
      .map((target) => ({
        user_id: target.id,
        kind: "broadcast",
        title,
        body,
        link: null,
        is_read: false,
      }));
    const { error } = await supabase.from("notifications").insert(batch);
    if (error) {
      return {
        ok: false,
        message: `Delivery stopped after ${delivered} of ${targetIds.length} accounts: ${error.message}`,
      };
    }
    delivered += batch.length;
  }

  const { data: broadcast, error: historyError } = await supabase
    .from("broadcasts")
    .insert({
      title,
      body,
      audience_role: audienceRole,
      audience_university: audienceUniversity,
      recipient_count: delivered,
      created_by: user.id,
    })
    .select("id")
    .single();

  if (historyError || !broadcast) {
    return {
      ok: false,
      message: `Notifications delivered to ${delivered} accounts, but broadcast history failed: ${historyError?.message ?? "unknown error"}`,
    };
  }

  await recordAudit(supabase, user.id, "create", "broadcasts", broadcast.id, {
    title,
    audience_role: audienceRole,
    audience_university: audienceUniversity,
    recipient_count: delivered,
    actor_university: profile.university ?? null,
  });

  revalidatePath("/admin/announcements");
  revalidatePath("/admin");
  revalidatePath("/admin/audit");
  return {
    ok: true,
    message: `Broadcast sent to ${delivered} active account${delivered === 1 ? "" : "s"}.`,
  };
}
