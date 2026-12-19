"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { passwordError } from "@/lib/password";
import { recordAudit } from "@/lib/staff";

export async function changePassword(formData: FormData) {
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");

  const problem = passwordError(password);
  if (problem) {
    redirect(`/account/password?error=${encodeURIComponent(problem)}`);
  }

  // Confirmation is checked on the server too: the browser's check is a
  // convenience, not a rule.
  if (password !== confirm) {
    redirect(
      `/account/password?error=${encodeURIComponent("The two passwords do not match.")}`,
    );
  }

  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  const { error } = await supabase.auth.updateUser({ password });

  if (error) {
    redirect(`/account/password?error=${encodeURIComponent(error.message)}`);
  }

  // Clear the forced-reset flag and stamp the change. Before
  // db/admin-operations.sql runs these columns do not exist; the password was
  // still changed, so only a real database failure is reported.
  if (userData.user) {
    const now = new Date().toISOString();
    const { error: profileError } = await supabase
      .from("profiles")
      .update({ must_change_password: false, password_changed_at: now })
      .eq("id", userData.user.id);

    if (
      profileError &&
      !/column|schema cache|does not exist/i.test(profileError.message)
    ) {
      redirect(
        `/account/password?error=${encodeURIComponent(
          `Password changed, but the account flag could not be cleared: ${profileError.message}`,
        )}`,
      );
    }

    await recordAudit(
      supabase,
      userData.user.id,
      "update",
      "profiles",
      userData.user.id,
      { security: "password_changed" },
    );
  }

  redirect("/account/password?done=1");
}
