import { NextResponse } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

/**
 * Exchange the one-time Auth email credential in a route handler, where the
 * recovery cookies may be written. Inside a Server Component the same call
 * silently loses the session on some Next.js versions, so the form would look
 * signed out.
 *
 * Both link styles are accepted:
 *   - `?code=…`                        PKCE flow (current default)
 *   - `?token_hash=…&type=recovery`    older email template links
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const type = (url.searchParams.get("type") ?? "recovery") as EmailOtpType;
  const supabase = await createClient();

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error)
      return NextResponse.redirect(new URL("/reset-password", url.origin));
    return NextResponse.redirect(
      new URL(
        `/reset-password?error=${encodeURIComponent(error.message)}`,
        url.origin,
      ),
    );
  }

  if (tokenHash) {
    const { error } = await supabase.auth.verifyOtp({
      type,
      token_hash: tokenHash,
    });
    if (!error)
      return NextResponse.redirect(new URL("/reset-password", url.origin));
    return NextResponse.redirect(
      new URL(
        `/reset-password?error=${encodeURIComponent(error.message)}`,
        url.origin,
      ),
    );
  }

  return NextResponse.redirect(new URL("/forgot-password", url.origin));
}
