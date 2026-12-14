"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { createAccount } from "@/lib/accounts";
import { recordAudit } from "@/lib/staff";
import { universities } from "@/lib/universities";

export type RegisterState = { ok: boolean; message: string };

function universityForEmail(email: string) {
  return universities.find((university) =>
    university.domains.some((domain) => email.endsWith(`@${domain}`)),
  );
}

/**
 * The registrar: an administrator creates a student or teacher account.
 *
 * Students cannot register themselves anywhere in the product. The administrator
 * enters the name, roll number and contact details, hands the credentials to the
 * student, and only then can the student sign in. Name, roll number, role and
 * account status stay administrator-owned afterwards (db/account-control.sql).
 */
export async function registerPerson(
  formData: FormData,
): Promise<RegisterState> {
  const { supabase, user, profile } = await requireRole("admin");

  const fullName = String(formData.get("full_name") ?? "").trim();
  const role = String(formData.get("role") ?? "student");
  const idNumber = String(formData.get("id_number") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const phone = String(formData.get("phone") ?? "").trim();
  const department = String(formData.get("department") ?? "").trim();
  const classId = String(formData.get("class_id") ?? "").trim();

  if (role !== "student" && role !== "faculty") {
    return { ok: false, message: "Choose student or faculty." };
  }
  if (fullName.length < 3) {
    return { ok: false, message: "Enter the person's full name." };
  }
  if (!idNumber) {
    return {
      ok: false,
      message: role === "student" ? "Enter the student's roll number." : "Enter the staff number.",
    };
  }
  if (password.length < 8) {
    return { ok: false, message: "Set a temporary password of at least 8 characters." };
  }

  const university = universityForEmail(email);
  if (!university) {
    return {
      ok: false,
      message: "Use an official university email address from the supported university list.",
    };
  }

  // An administrator registers people for their own university only. Without
  // this check a Zhengzhou administrator could issue an account on a Henan
  // address while the profile still claimed Zhengzhou, which is exactly the
  // kind of mismatch a registrar must not be able to create.
  const adminUniversity = universities.find(
    (entry) => entry.name === profile.university,
  );
  if (!adminUniversity) {
    return {
      ok: false,
      message:
        "Your administrator account has no university set. Ask the platform administrator to fix it before registering anyone.",
    };
  }
  if (adminUniversity.slug !== university.slug) {
    return {
      ok: false,
      message: `That address belongs to ${university.name}. You can register ${adminUniversity.name} accounts only.`,
    };
  }

  const created = await createAccount({
    email,
    password,
    fullName,
    role,
    idNumber,
    phone: phone || null,
    department: department || null,
    university: adminUniversity.name,
  });

  if (!created.ok) return { ok: false, message: created.message };

  if (role === "student" && classId) {
    const { error } = await supabase.from("class_members").insert({
      class_id: classId,
      student_id: created.userId,
    });
    if (error) {
      return {
        ok: false,
        message: `The account was created, but the class enrolment failed: ${error.message}. Add the student to a class from Classes.`,
      };
    }
  }

  await recordAudit(supabase, user.id, "create", "profiles", created.userId, {
    email,
    role,
    id_number: idNumber,
    class_id: classId || null,
  });

  revalidatePath("/admin/people");
  revalidatePath("/admin/classes");
  revalidatePath("/admin");

  return {
    ok: true,
    message: `${fullName} is registered. Give them their ${role === "student" ? "roll number" : "staff number"} or email and the temporary password — they can sign in with either the ID or the email.`,
  };
}
