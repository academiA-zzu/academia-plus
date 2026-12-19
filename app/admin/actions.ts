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
  revalidatePath("/admin/security");
  revalidatePath("/admin/academics");
}

async function activeAdminCount(
  supabase: Awaited<ReturnType<typeof requireRole>>["supabase"],
) {
  const { count } = await supabase
    .from("profiles")
    .select("id", { count: "exact", head: true })
    .eq("role", "admin")
    .eq("is_active", true);
  return count ?? 0;
}

function isUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value,
  );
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
  const confirm = String(formData.get("confirm_role") ?? "").trim();

  if (!ROLES.includes(role as (typeof ROLES)[number])) {
    return { ok: false, message: "Choose student, faculty or admin." };
  }
  if (!id) return { ok: false, message: "No person selected." };
  if (id === user.id) {
    return { ok: false, message: "You cannot change your own role." };
  }

  const { data: before } = await supabase
    .from("profiles")
    .select("role, email, is_active, full_name")
    .eq("id", id)
    .maybeSingle();

  if (!before) return { ok: false, message: "That account no longer exists." };

  if (role === "admin" && before.role !== "admin" && confirm !== "PROMOTE ADMIN") {
    return {
      ok: false,
      message:
        "Promoting someone to administrator needs the typed confirmation PROMOTE ADMIN.",
    };
  }

  // Guardrail: an administrator demotion may never remove the last active
  // administrator from the console.
  if (
    before.role === "admin" &&
    before.is_active &&
    role !== "admin" &&
    (await activeAdminCount(supabase)) <= 1
  ) {
    return { ok: false, message: "At least one active administrator must remain." };
  }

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

  const { data: before } = await supabase
    .from("profiles")
    .select("role, is_active, email")
    .eq("id", id)
    .maybeSingle();

  if (!before) return { ok: false, message: "That account no longer exists." };

  if (
    !next &&
    before.is_active &&
    before.role === "admin" &&
    (await activeAdminCount(supabase)) <= 1
  ) {
    return { ok: false, message: "At least one active administrator must remain." };
  }

  const { error } = await supabase
    .from("profiles")
    .update({ is_active: next, updated_at: new Date().toISOString() })
    .eq("id", id);

  if (error) return { ok: false, message: error.message };

  await recordAudit(supabase, user.id, "update", "profiles", id, {
    email: before.email ?? null,
    is_active: next,
  });

  revalidateCampus();
  return {
    ok: true,
    message: next ? "Account reactivated." : "Account deactivated.",
  };
}

/** Force every active session for a person to sign in again. */
export async function forceSignOutPerson(
  formData: FormData,
): Promise<ActionState> {
  const { supabase, user } = await requireRole("admin");
  const id = String(formData.get("id") ?? "");
  if (!isUuid(id)) return { ok: false, message: "No valid person selected." };
  if (id === user.id) {
    return { ok: false, message: "Use Sign out for your own session." };
  }

  const now = new Date().toISOString();
  const { error } = await supabase
    .from("profiles")
    .update({ session_revoked_at: now })
    .eq("id", id);

  if (error) {
    return {
      ok: false,
      message: /column|schema cache/i.test(error.message)
        ? "Run db/admin-operations.sql in Supabase first to enable account security controls."
        : error.message,
    };
  }

  await recordAudit(supabase, user.id, "update", "profiles", id, {
    security: "force_sign_out",
    session_revoked_at: now,
  });
  revalidateCampus();
  revalidatePath(`/admin/people/${id}`);
  return { ok: true, message: "All existing sessions for this person will be rejected." };
}

/**
 * Force a password reset: end existing sessions and keep the person on the
 * password screen after their next sign-in until they choose a new password.
 */
export async function forcePasswordResetPerson(
  formData: FormData,
): Promise<ActionState> {
  const { supabase, user } = await requireRole("admin");
  const id = String(formData.get("id") ?? "");
  if (!isUuid(id)) return { ok: false, message: "No valid person selected." };
  if (id === user.id) {
    return {
      ok: false,
      message: "Change your own password from the password page instead.",
    };
  }

  const now = new Date().toISOString();
  const { error } = await supabase
    .from("profiles")
    .update({
      session_revoked_at: now,
      must_change_password: true,
    })
    .eq("id", id);

  if (error) {
    return {
      ok: false,
      message: /column|schema cache/i.test(error.message)
        ? "Run db/admin-operations.sql in Supabase first to enable account security controls."
        : error.message,
    };
  }

  await recordAudit(supabase, user.id, "update", "profiles", id, {
    security: "force_password_reset",
    session_revoked_at: now,
  });
  revalidateCampus();
  revalidatePath(`/admin/people/${id}`);
  return {
    ok: true,
    message:
      "Sessions ended. This person must choose a new password after signing in again.",
  };
}

/** Add an active student to a class roster. */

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

export async function addClassMember(
  formData: FormData,
): Promise<ActionState> {
  const { supabase, user } = await requireRole("admin");
  const classId = String(formData.get("class_id") ?? "");
  const studentId = String(formData.get("student_id") ?? "");

  if (!isUuid(classId) || !isUuid(studentId)) {
    return { ok: false, message: "Choose a class and a student." };
  }

  const [{ data: klass }, { data: student }] = await Promise.all([
    supabase.from("classes").select("id, code").eq("id", classId).maybeSingle(),
    supabase
      .from("profiles")
      .select("id, role, is_active, full_name")
      .eq("id", studentId)
      .maybeSingle(),
  ]);

  if (!klass) return { ok: false, message: "That class no longer exists." };
  if (!student) return { ok: false, message: "That student no longer exists." };
  if (student.role !== "student") {
    return { ok: false, message: "Only student accounts can join a class roster." };
  }
  if (!student.is_active) {
    return { ok: false, message: "Reactivate the student before adding them to a class." };
  }

  const { error } = await supabase.from("class_members").insert({
    class_id: classId,
    student_id: studentId,
  });

  if (error) {
    return {
      ok: false,
      message:
        error.code === "23505"
          ? `${student.full_name ?? "That student"} is already on this roster.`
          : error.message,
    };
  }

  await recordAudit(supabase, user.id, "create", "class_members", classId, {
    class_code: klass.code,
    student_id: studentId,
  });
  revalidateCampus();
  revalidatePath(`/admin/classes/${classId}`);
  return {
    ok: true,
    message: `${student.full_name ?? "Student"} added to ${klass.code}.`,
  };
}

export async function removeClassMember(
  formData: FormData,
): Promise<ActionState> {
  const { supabase, user } = await requireRole("admin");
  const classId = String(formData.get("class_id") ?? "");
  const studentId = String(formData.get("student_id") ?? "");

  if (!isUuid(classId) || !isUuid(studentId)) {
    return { ok: false, message: "No roster entry selected." };
  }

  const { data: klass } = await supabase
    .from("classes")
    .select("code")
    .eq("id", classId)
    .maybeSingle();

  const { error } = await supabase
    .from("class_members")
    .delete()
    .eq("class_id", classId)
    .eq("student_id", studentId);

  if (error) return { ok: false, message: error.message };

  await recordAudit(supabase, user.id, "delete", "class_members", classId, {
    class_code: klass?.code ?? null,
    student_id: studentId,
  });
  revalidateCampus();
  revalidatePath(`/admin/classes/${classId}`);
  return {
    ok: true,
    message: "Student removed from the roster. Attendance history is preserved.",
  };
}
