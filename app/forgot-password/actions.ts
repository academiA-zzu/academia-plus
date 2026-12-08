"use server";

import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";

/**
 * Ask Supabase Auth to email a real reset link to the registered address.
 *
 * The response is deliberately identical whether the address exists or not, so
 * the form cannot be used to discover accounts. Actual delivery depends on the
 * Supabase project's email/SMTP configuration; this action does not pretend a
 * message was delivered when the provider is not configured.
 */
export async function requestPasswordReset(formData: FormData) {
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();

  if (!email.includes("@"))
    return { error: "Enter your registered email address." };

  const origin =
    (await headers()).get("origin") ??
    process.env.NEXT_PUBLIC_APP_URL ??
    "http://localhost:3000";
  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${origin}/reset-password`,
  });

  if (error) return { error: error.message };

  return {
    ok: "If that account exists, a reset link has been sent to its registered email. Open the link within 30 minutes.",
  };
}
