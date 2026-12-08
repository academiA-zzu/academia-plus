"use server";

import { createClient } from "@/lib/supabase/server";
import { passwordError } from "@/lib/password";

/** Set the new password inside the one-time recovery session emailed by Auth. */
export async function updatePassword(formData: FormData) {
  const password = String(formData.get("password") ?? "");
  const confirmation = String(formData.get("confirmation") ?? "");

  const weak = passwordError(password);
  if (weak) return { error: weak };
  if (password !== confirmation) {
    return { error: "The two passwords do not match." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: error.message };

  return {
    ok: "Your password has been changed. You can now sign in with the new password.",
  };
}
