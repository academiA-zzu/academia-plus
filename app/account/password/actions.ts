"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { passwordError } from "@/lib/password";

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
  const { error } = await supabase.auth.updateUser({ password });

  if (error) {
    redirect(`/account/password?error=${encodeURIComponent(error.message)}`);
  }

  redirect("/account/password?done=1");
}
