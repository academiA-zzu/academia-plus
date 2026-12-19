import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type Role = "student" | "faculty" | "admin";

export type Profile = {
  id: string;
  full_name: string | null;
  role: Role;
  student_no: string | null;
  staff_no: string | null;
  department: string | null;
  /** Private storage path of the profile photo, if one was uploaded. */
  avatar_url?: string | null;
  /** Which university the account belongs to. Null until the column is filled. */
  university?: string | null;
  /** Set by db/admin-operations.sql; absent before the migration runs. */
  must_change_password?: boolean | null;
  session_revoked_at?: string | null;
  password_changed_at?: string | null;
  is_active?: boolean | null;
};

/**
 * Current user plus their profile row. Returns nulls when nobody is signed in.
 */
export async function getSessionProfile() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { supabase, user: null, profile: null as Profile | null };
  }

  // select("*") so a new profile column (university) does not break the shell
  // before the migration has run.
  const { data } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  return { supabase, user, profile: (data as Profile | null) ?? null };
}

/**
 * Guard for a role area. Hiding a button in the interface is not security: a
 * student who types /admin by hand must be refused by the server. That is what
 * this does.
 */
export async function requireRole(role: Role) {
  const session = await getSessionProfile();

  if (!session.user) {
    redirect(`/login?next=/${role}`);
  }

  if (!session.profile) {
    // Signed in but no profile row — the seed or the trigger has not run.
    redirect("/no-profile");
  }

  if (session.profile.is_active === false) {
    redirect("/signin?reason=disabled");
  }

  if (session.profile.role !== role) {
    redirect(`/${session.profile.role}`);
  }

  return { ...session, profile: session.profile };
}

export const roleLabel: Record<Role, string> = {
  student: "Student",
  faculty: "Faculty",
  admin: "Administrator",
};
