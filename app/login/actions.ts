"use server";

import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { rateLimitMessage, takeRateLimit } from "@/lib/rate-limit";
import { domainList, emailBelongsTo, findUniversity } from "@/lib/universities";
import { findSchool } from "@/lib/zzu-schools";

/**
 * Sends the person back to the step they were on, with the reason.
 *
 * The university and role travel along so a wrong password does not throw away
 * the two choices already made.
 */
function back(
  message: string,
  university: string,
  role: string,
  next?: string,
  school?: string,
): never {
  const params = new URLSearchParams({ error: message });
  if (university) params.set("u", university);
  if (role) params.set("role", role);
  if (school) params.set("school", school);
  if (next) params.set("next", next);

  redirect(`/signin?${params.toString()}`);
}

export async function signIn(formData: FormData) {
  // The address is case-insensitive; a staff number is not. Keep the typed
  // value for the ID lookup and use the lower-cased copy for the e-mail path
  // and for the rate-limit bucket, so "ZZU-SE-001" still finds the profile the
  // administrator issued (it was being lower-cased before the lookup and could
  // never match).
  const typed = String(formData.get("email") ?? "").trim();
  const identifier = typed.toLowerCase();
  const password = String(formData.get("password") ?? "");
  const universitySlug = String(formData.get("university") ?? "");
  const role = String(formData.get("role") ?? "");
  const next = String(formData.get("next") ?? "");
  const school = findSchool(String(formData.get("school") ?? ""))?.slug ?? "";

  const university = findUniversity(universitySlug);
  if (!university) {
    // No university means layer one was skipped or the link is stale.
    redirect("/signin");
  }

  if (university.status !== "live") {
    back(
      `Sign-in is not open for ${university.name} on this deployment yet. Choose Zhengzhou University for the demonstration.`,
      university.slug,
      role,
      next,
    );
  }

  if (!identifier || !password) {
    back(
      "Enter both your ID or email and your password.",
      university.slug,
      role,
      next,
      school,
    );
  }

  const supabase = await createClient();
  const admin = createAdminClient();

  // Sign-in is the only unauthenticated write path, and roll numbers are
  // sequential, so attempts are counted per identifier before any lookup or
  // password check happens. The counter lives in Postgres, so a cold start does
  // not reset it. When the limiter is degraded (migration missing) the caller is
  // let through rather than locked out of the demonstration.
  const limiter = await takeRateLimit(
    admin ?? supabase,
    `login:${identifier}`,
    10,
    900,
  );
  if (!limiter.allowed) {
    back(
      rateLimitMessage(limiter, "signing in") ??
        "Too many attempts. Try again in a few minutes.",
      university.slug,
      role,
      next,
      school,
    );
  }

  // A student signs in with the roll number the administrator issued. Resolve
  // it to the account email first; the university domain rule below is applied
  // to that resolved address, so an ID from another campus still cannot enter.
  //
  // The lookup runs through the service-role client, not through a public
  // database function: with the publishable key anyone could otherwise turn the
  // sequential roll numbers into a list of student email addresses.
  let email = identifier;
  if (!identifier.includes("@")) {
    if (!admin) {
      back(
        "ID sign-in is not configured on this server. Use your university email address.",
        university.slug,
        role,
        next,
        school,
      );
    }

    let resolved: string | null = null;
    // Case-insensitive match, with the LIKE wildcards escaped so an underscore
    // or percent sign in an ID is read as a character and not as a pattern.
    const idPattern = typed.replace(/[\\%_]/g, (char) => `\\${char}`);
    for (const column of ["student_no", "staff_no"] as const) {
      const { data, error } = await admin
        .from("profiles")
        .select("email")
        .ilike(column, idPattern)
        .eq("is_active", true)
        .limit(1)
        .maybeSingle();
      if (error) {
        back(
          "ID sign-in is not available right now. Use your university email address.",
          university.slug,
          role,
          next,
          school,
        );
      }
      if (data?.email) {
        resolved = data.email as string;
        break;
      }
    }

    if (!resolved) {
      back(
        "ID or password is incorrect.",
        university.slug,
        role,
        next,
        school,
      );
    }
    email = resolved.toLowerCase();
  }

  // Layer one is enforced here, not only in the interface: an address from
  // another university must not sign in through this door.
  if (!emailBelongsTo(university, email)) {
    back(
      `That address is not a ${university.name} account. This university accepts ${domainList(university)} addresses only.`,
      university.slug,
      role,
      next,
    );
  }

  const { data: signedIn, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    // Same message for a wrong password and an unknown account: telling them
    // apart would let someone discover which accounts exist.
    back(
      "ID/email or password is incorrect.",
      university.slug,
      role,
      next,
      school,
    );
  }

  // A disabled account must not keep a session, even if the person knows a
  // valid password. Email sign-in does not pass through the roll-number lookup
  // above, so the active flag is checked explicitly here.
  if (signedIn.user) {
    const { data: account } = await supabase
      .from("profiles")
      .select("is_active")
      .eq("id", signedIn.user.id)
      .maybeSingle();
    if (account && account.is_active === false) {
      await supabase.auth.signOut();
      back(
        "This account has been disabled. Contact your administrator.",
        university.slug,
        role,
        next,
        school,
      );
    }
  }

  // The chosen school is a display preference for the faculty workspace, not a
  // permission: access still comes from the classes the teacher actually owns.
  const jar = await cookies();
  if (school) {
    jar.set("academia_school", school, {
      path: "/",
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 90,
    });
  } else {
    jar.delete("academia_school");
  }

  // The dashboard comes from the role in the database, never from the button
  // that was pressed — a student who chose "Administrator" still lands on
  // /student.
  const safeNext = next.startsWith("/") && !next.startsWith("//") ? next : "/";
  redirect(safeNext);
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
