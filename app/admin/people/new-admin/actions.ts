"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { createAccount } from "@/lib/accounts";
import { passwordError } from "@/lib/password";
import { recordAudit } from "@/lib/staff";
import { universities } from "@/lib/universities";

export type NewAdminState = { ok: boolean; message: string };

function universityForEmail(email: string) {
  return universities.find((university) =>
    university.domains.some((domain) => email.endsWith(`@${domain}`)),
  );
}

/**
 * Creates an additional administrator account.
 *
 * Unlike a role change in the table, this uses a dedicated form and requires
 * the administrator to type ADD ADMIN. The email must belong to the same
 * university as the signed-in administrator, mirroring the registrar rule.
 */
export async function createAdminAccount(
  formData: FormData,
): Promise<NewAdminState> {
  const { supabase, user, profile } = await requireRole("admin");

  const fullName = String(formData.get("full_name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const staffNumber = String(formData.get("staff_no") ?? "").trim();
  const department = String(formData.get("department") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const confirmation = String(formData.get("confirmation") ?? "").trim();

  if (confirmation !== "ADD ADMIN") {
    return {
      ok: false,
      message: "Type ADD ADMIN exactly to confirm a new administrator account.",
    };
  }
  if (fullName.length < 3) {
    return { ok: false, message: "Enter the administrator's full name." };
  }
  if (!staffNumber) {
    return { ok: false, message: "Enter a staff number for the administrator." };
  }

  const passwordProblem = passwordError(password);
  if (passwordProblem) return { ok: false, message: passwordProblem };

  const university = universityForEmail(email);
  if (!university) {
    return {
      ok: false,
      message: "Use an official email address from the supported university list.",
    };
  }

  const adminUniversity = universities.find(
    (entry) => entry.name === profile.university,
  );
  if (!adminUniversity) {
    return {
      ok: false,
      message: "Your administrator account has no university set.",
    };
  }
  if (adminUniversity.slug !== university.slug) {
    return {
      ok: false,
      message: `You can add administrators for ${adminUniversity.name} only.`,
    };
  }

  const created = await createAccount({
    email,
    password,
    fullName,
    role: "admin",
    idNumber: staffNumber,
    department: department || null,
    university: adminUniversity.name,
  });

  if (!created.ok) return { ok: false, message: created.message };

  // The new administrator chooses their own password on first sign-in.
  // If the migration has not run yet the flag cannot be stored; say so
  // instead of claiming a reset requirement that was not saved.
  const { error: flagError } = await supabase
    .from("profiles")
    .update({ must_change_password: true })
    .eq("id", created.userId);

  await recordAudit(supabase, user.id, "create", "profiles", created.userId, {
    email,
    role: "admin",
    staff_no: staffNumber,
    confirmed_with: "ADD ADMIN",
  });

  revalidatePath("/admin/people");
  revalidatePath("/admin");
  revalidatePath("/admin/audit");
  return {
    ok: true,
    message: flagError
      ? `${fullName} is now an administrator, but the first-sign-in password reset flag could not be saved. Run db/admin-operations.sql, then use Force password reset for this account.`
      : `${fullName} is now an administrator. Share the staff number and temporary password privately; they must change it after first sign-in.`,
  };
}
