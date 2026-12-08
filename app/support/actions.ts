"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getSessionProfile } from "@/lib/auth";

export type SupportMessage = {
  id: string;
  sender_id: string;
  body: string;
  created_at: string;
  read_by_user_at: string | null;
  read_by_admin_at: string | null;
};

async function requireUser() {
  const session = await getSessionProfile();
  if (!session.user) redirect("/signin");
  if (!session.profile) redirect("/no-profile");
  return { ...session, profile: session.profile };
}

/** Read one support thread. A user may read only their own; an admin any. */
export async function supportSnapshot(ownerId: string) {
  const { supabase, user, profile } = await requireUser();
  const isAdmin = profile.role === "admin";
  if (!isAdmin && ownerId !== user.id) return { ok: false, messages: [] };

  const { data } = await supabase
    .from("support_messages")
    .select(
      "id, sender_id, body, created_at, read_by_user_at, read_by_admin_at",
    )
    .eq("user_id", ownerId)
    .order("created_at", { ascending: true });

  await supabase
    .from("support_messages")
    .update(
      isAdmin
        ? { read_by_admin_at: new Date().toISOString() }
        : { read_by_user_at: new Date().toISOString() },
    )
    .eq("user_id", ownerId)
    .neq("sender_id", user.id)
    .is(isAdmin ? "read_by_admin_at" : "read_by_user_at", null);

  return {
    ok: true,
    messages: (data ?? []) as SupportMessage[],
    selfId: user.id,
  };
}

export async function sendSupportMessage(formData: FormData) {
  const { supabase, user, profile } = await requireUser();
  const isAdmin = profile.role === "admin";
  const ownerId = isAdmin ? String(formData.get("ownerId") ?? "") : user.id;
  const body = String(formData.get("body") ?? "").trim();

  if (!ownerId || !body) return { error: "Write a message first." };
  if (body.length > 2000)
    return { error: "Keep the message under 2,000 characters." };

  const { error } = await supabase.from("support_messages").insert({
    user_id: ownerId,
    sender_id: user.id,
    body,
  });
  if (error) {
    if (/schema cache|does not exist|relation/i.test(error.message)) {
      return {
        error:
          "Team chat is not switched on for this database yet. Ask the administrator to run db/final-support.sql, then send again.",
      };
    }
    return { error: error.message };
  }

  await supabase.rpc("support_notify", {
    p_user: ownerId,
    p_title: isAdmin
      ? "Reply from Team AcademiA+"
      : `Support message from ${profile.full_name ?? "a user"}`,
    p_body: body.slice(0, 180),
  });

  revalidatePath("/support");
  revalidatePath("/admin/support");
  return { ok: true };
}
