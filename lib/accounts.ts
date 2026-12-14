import { createAdminClient } from "@/lib/supabase/admin";

export type NewAccount = {
  email: string;
  password: string;
  fullName: string;
  role: "student" | "faculty" | "admin";
  /** Roll number for a student, staff number for faculty or an administrator. */
  idNumber?: string | null;
  phone?: string | null;
  department?: string | null;
  university?: string | null;
};

export type AccountResult =
  | { ok: true; userId: string }
  | { ok: false; message: string };

/**
 * Creates one Auth user and its profile row.
 *
 * Students never go through this themselves: it is called by the administrator
 * registrar and by the one-time first-administrator bootstrap. `email_confirm`
 * is set because the account is issued by the university, not self-registered,
 * so there is nothing to verify by clicking a link.
 */
export async function createAccount(input: NewAccount): Promise<AccountResult> {
  const admin = createAdminClient();
  if (!admin) {
    return {
      ok: false,
      message:
        "Account creation is not configured on this server. Add SUPABASE_SERVICE_ROLE_KEY to the environment first.",
    };
  }

  const email = input.email.trim().toLowerCase();

  // Check the roll/staff number before creating anything: a duplicate should
  // not cost an Auth user that then has to be deleted again.
  if (input.idNumber) {
    const column = input.role === "student" ? "student_no" : "staff_no";
    const { data: clash } = await admin
      .from("profiles")
      .select("id")
      .eq(column, input.idNumber)
      .limit(1);
    if (clash && clash.length > 0) {
      return {
        ok: false,
        message: `That ${input.role === "student" ? "roll number" : "staff number"} is already registered to another account.`,
      };
    }
  }

  const { data, error } = await admin.auth.admin.createUser({
    email,
    password: input.password,
    email_confirm: true,
  });

  if (error || !data.user) {
    const message = /already been registered|already exists/i.test(error?.message ?? "")
      ? "That email address already has an account. Use a different address or ask an administrator to reset the existing one."
      : (error?.message ?? "Could not create the account.");
    return { ok: false, message };
  }

  const userId = data.user.id;
  const profile = {
    id: userId,
    email,
    full_name: input.fullName.trim(),
    role: input.role,
    student_no: input.role === "student" ? (input.idNumber ?? null) : null,
    staff_no: input.role === "student" ? null : (input.idNumber ?? null),
    phone: input.phone ?? null,
    department: input.department ?? null,
    university: input.university ?? null,
    is_active: true,
  };

  const { error: profileError } = await admin
    .from("profiles")
    .upsert(profile, { onConflict: "id" });

  if (profileError) {
    // Do not leave an Auth user with no profile: the app would strand them on
    // /no-profile with no way to fix it themselves.
    await admin.auth.admin.deleteUser(userId);
    const message =
      profileError.code === "23505"
        ? "That roll number, staff number or email is already in use."
        : profileError.message;
    return { ok: false, message };
  }

  return { ok: true, userId };
}
