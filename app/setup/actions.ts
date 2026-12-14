"use server";

import { createAccount } from "@/lib/accounts";
import { createAdminClient } from "@/lib/supabase/admin";
import { emailBelongsTo, findUniversity } from "@/lib/universities";

export type SetupState = { ok: boolean; message: string };

/**
 * One-time bootstrap of a university's first administrator.
 *
 * The university receives the platform with no accounts, so somebody must be
 * able to create the first registrar. This action allows exactly that, and then
 * closes: as soon as an administrator exists for the university, further
 * attempts are refused and every later account is created from /admin/register.
 *
 * Optional extra gate: set ADMIN_SETUP_KEY in the environment and the form must
 * present the same key. That lets the handover happen on a public URL without
 * leaving an open administrator sign-up on the internet.
 */
export async function bootstrapAdmin(
  formData: FormData,
): Promise<SetupState> {
  const slug = String(formData.get("university") ?? "");
  const fullName = String(formData.get("full_name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const staffNo = String(formData.get("staff_no") ?? "").trim();
  const setupKey = String(formData.get("setup_key") ?? "");

  const university = findUniversity(slug);
  if (!university) return { ok: false, message: "Choose a university first." };
  if (fullName.length < 3) {
    return { ok: false, message: "Enter the administrator's full name." };
  }
  if (!emailBelongsTo(university, email)) {
    return {
      ok: false,
      message: `Use an official ${university.name} address (${university.domains.join(" or ")}).`,
    };
  }
  if (password.length < 8) {
    return { ok: false, message: "Choose a password of at least 8 characters." };
  }

  const configuredKey = process.env.ADMIN_SETUP_KEY;
  if (configuredKey && setupKey !== configuredKey) {
    return { ok: false, message: "The institution setup key is not correct." };
  }
  // On a public deployment the bootstrap must never be an open door: without a
  // setup key it only runs on a developer machine. Set ADMIN_SETUP_KEY before
  // handing the URL to a university.
  if (!configuredKey && process.env.NODE_ENV === "production") {
    return {
      ok: false,
      message:
        "First-administrator setup is locked on this deployment. Ask the development team for the institution setup key (ADMIN_SETUP_KEY).",
    };
  }

  const admin = createAdminClient();
  if (!admin) {
    return {
      ok: false,
      message:
        "Account creation is not configured on this server. Add SUPABASE_SERVICE_ROLE_KEY to the environment first.",
    };
  }

  // Any existing administrator for this university closes the bootstrap. A null
  // university counts too: older admin rows predate the university column.
  // Two explicit queries rather than an `or(...)` string: university names
  // contain spaces, which PostgREST does not parse reliably inside `or`.
  const [forUniversity, legacy] = await Promise.all([
    admin
      .from("profiles")
      .select("id")
      .eq("role", "admin")
      .eq("university", university.name)
      .limit(1),
    admin
      .from("profiles")
      .select("id")
      .eq("role", "admin")
      .is("university", null)
      .limit(1),
  ]);

  if (forUniversity.error || legacy.error) {
    // Fail closed. A schema that is not migrated yet must not look like "no
    // administrator exists", or the bootstrap would reopen by accident.
    return {
      ok: false,
      message: `Could not check existing administrators: ${
        forUniversity.error?.message ?? legacy.error?.message
      }. Run db/account-control.sql first.`,
    };
  }

  if ((forUniversity.data?.length ?? 0) > 0 || (legacy.data?.length ?? 0) > 0) {
    return {
      ok: false,
      message:
        "An administrator already exists for this university. Ask them to create accounts from People → Register, or to reset your password.",
    };
  }

  const created = await createAccount({
    email,
    password,
    fullName,
    role: "admin",
    idNumber: staffNo || null,
    department: "Administration",
    university: university.name,
  });

  if (!created.ok) return { ok: false, message: created.message };

  await admin.from("audit_log").insert({
    actor_id: created.userId,
    action: "create",
    entity: "profiles",
    entity_id: created.userId,
    after: { university: university.name, email, first_admin: true },
  });

  return {
    ok: true,
    message:
      "Administrator created. Sign in with this email and password, then register your students from People → Register.",
  };
}
