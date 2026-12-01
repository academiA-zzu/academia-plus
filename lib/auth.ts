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

  const { data } = await supabase
    .from("profiles")
    .select("id, full_name, role, student_no, staff_no, department")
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
