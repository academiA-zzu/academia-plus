"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/** Keeps digits and a leading +, nothing else. */
function normalisePhone(raw: string): string | null {
  const cleaned = raw.replace(/[^\d+]/g, "");
  if (!/^\+?\d{8,15}$/.test(cleaned)) return null;
  return cleaned.startsWith("+") ? cleaned : `+${cleaned}`;
}

function explain(message: string): string {
  if (message.toLowerCase().includes("phone provider")) {
    return "SMS sign-in is not enabled on this deployment yet. Use email and password, or ask the administrator to configure an SMS provider.";
  }
  if (message.toLowerCase().includes("rate limit")) {
    return "Too many codes requested. Wait a few minutes and try again.";
  }
  return message;
}

/** Keeps the university chosen in layer one attached to every step. */
function phoneUrl(university: string, params: Record<string, string> = {}) {
  const search = new URLSearchParams(params);
  if (university) search.set("u", university);
  const query = search.toString();
  return query ? `/login/phone?${query}` : "/login/phone";
}

export async function sendCode(formData: FormData) {
  const university = String(formData.get("university") ?? "");
  const phone = normalisePhone(String(formData.get("phone") ?? ""));

  if (!phone) {
    redirect(
      phoneUrl(university, {
        error:
          "Enter a phone number with a country code, for example +8613800138000.",
      }),
    );
  }

  const supabase = await createClient();

  // shouldCreateUser: false — accounts are made by the administrator, so a
  // stranger's number must not become an account by trying to sign in.
  const { error } = await supabase.auth.signInWithOtp({
    phone,
    options: { shouldCreateUser: false },
  });

  if (error) {
    redirect(phoneUrl(university, { error: explain(error.message) }));
  }

  redirect(phoneUrl(university, { step: "code", phone }));
}

export async function verifyCode(formData: FormData) {
  const university = String(formData.get("university") ?? "");
  const phone = String(formData.get("phone") ?? "");
  const token = String(formData.get("token") ?? "").trim();

  if (!phone || token.length < 4) {
    redirect(
      phoneUrl(university, {
        step: "code",
        phone,
        error: "Enter the code from the message.",
      }),
    );
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({
    phone,
    token,
    type: "sms",
  });

  if (error) {
    redirect(
      phoneUrl(university, {
        step: "code",
        phone,
        error: explain(error.message),
      }),
    );
  }

  redirect("/");
}
