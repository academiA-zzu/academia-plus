"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { recordAudit } from "@/lib/staff";

export type ActionState = { ok: boolean; message: string };

const ROLES = ["student", "faculty", "admin"] as const;

function revalidateCampus() {
  revalidatePath("/admin");
  revalidatePath("/admin/people");
  revalidatePath("/admin/classes");
  revalidatePath("/admin/universities");
}

/**
 * Changes a person's role.
 *
 * An administrator may not change their own role: a single click would otherwise
 * lock the last administrator out of the console, and there is no recovery path
 * in the interface. Everything else is allowed by the policy and recorded.
 */
export async function updatePersonRole(
  formData: FormData,
): Promise<ActionState> {
  const { supabase, user } = await requireRole("admin");
  const id = String(formData.get("id") ?? "");
  const role = String(formData.get("role") ?? "");

  if (!ROLES.includes(role as (typeof ROLES)[number])) {
    return { ok: false, message: "Choose student, faculty or admin." };
  }
  if (!id) return { ok: false, message: "No person selected." };
  if (id === user.id) {
    return { ok: false, message: "You cannot change your own role." };
  }

  const { data: before } = await supabase
    .from("profiles")
    .select("role, email")
    .eq("id", id)
    .maybeSingle();

  const { error } = await supabase
    .from("profiles")
    .update({ role, updated_at: new Date().toISOString() })
    .eq("id", id);

  if (error) return { ok: false, message: error.message };

  await recordAudit(supabase, user.id, "update", "profiles", id, {
    email: before?.email ?? null,
    from: before?.role ?? null,
    to: role,
  });

  revalidateCampus();
  return { ok: true, message: `Role changed to ${role}.` };
}

export async function togglePersonActive(
  formData: FormData,
): Promise<ActionState> {
  const { supabase, user } = await requireRole("admin");
  const id = String(formData.get("id") ?? "");
  const next = String(formData.get("is_active") ?? "") === "true";

  if (!id) return { ok: false, message: "No person selected." };
  if (id === user.id) {
    return { ok: false, message: "You cannot deactivate your own account." };
  }

  const { error } = await supabase
    .from("profiles")
    .update({ is_active: next, updated_at: new Date().toISOString() })
    .eq("id", id);

  if (error) return { ok: false, message: error.message };

  await recordAudit(supabase, user.id, "update", "profiles", id, {
    is_active: next,
  });

  revalidateCampus();
  return {
    ok: true,
    message: next ? "Account reactivated." : "Account deactivated.",
  };
}

/**
 * Creates a class.
 *
 * The code is the human key that appears on every screen, so it is required and
 * unique in the database. A teacher is optional at creation — an administrator
 * can assign one later from the same screen.
 */
export async function createClass(formData: FormData): Promise<ActionState> {
  const { supabase, user } = await requireRole("admin");

  const code = String(formData.get("code") ?? "")
    .trim()
    .toUpperCase();
  const name = String(formData.get("name") ?? "").trim();
  const department = String(formData.get("department") ?? "").trim();
  const semester = String(formData.get("semester") ?? "").trim();
  const facultyId = String(formData.get("faculty_id") ?? "").trim();

  if (code.length < 3) {
    return { ok: false, message: "A class code is required, e.g. SE-2024-02." };
  }
  if (name.length < 3) {
    return { ok: false, message: "Write the class name." };
  }

  const { data, error } = await supabase
    .from("classes")
    .insert({
      code,
      name,
      department: department || null,
      semester: semester || null,
      faculty_id: facultyId || null,
      is_active: true,
    })
    .select("id")
    .single();

  if (error || !data) {
    return {
      ok: false,
      message:
        error?.code === "23505"
          ? "That class code is already in use."
          : (error?.message ?? "Could not create the class."),
    };
  }

  await recordAudit(supabase, user.id, "create", "classes", data.id, {
    code,
    name,
  });

  revalidateCampus();
  return { ok: true, message: `${code} created.` };
}

export async function assignFaculty(formData: FormData): Promise<ActionState> {
  const { supabase, user } = await requireRole("admin");
  const classId = String(formData.get("class_id") ?? "");
  const facultyId = String(formData.get("faculty_id") ?? "").trim();

  if (!classId) return { ok: false, message: "No class selected." };

  const { error } = await supabase
    .from("classes")
    .update({ faculty_id: facultyId || null })
    .eq("id", classId);

  if (error) return { ok: false, message: error.message };

  await recordAudit(supabase, user.id, "update", "classes", classId, {
    faculty_id: facultyId || null,
  });

  revalidateCampus();
  return { ok: true, message: "Teacher assignment saved." };
}

export async function toggleClassActive(
  formData: FormData,
): Promise<ActionState> {
  const { supabase, user } = await requireRole("admin");
  const classId = String(formData.get("class_id") ?? "");
  const next = String(formData.get("is_active") ?? "") === "true";

  if (!classId) return { ok: false, message: "No class selected." };

  const { error } = await supabase
    .from("classes")
    .update({ is_active: next })
    .eq("id", classId);

  if (error) return { ok: false, message: error.message };

  await recordAudit(supabase, user.id, "update", "classes", classId, {
    is_active: next,
  });

  revalidateCampus();
  return {
    ok: true,
    message: next ? "Class reactivated." : "Class archived.",
  };
}
