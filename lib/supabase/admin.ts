import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import "server-only";

/**
 * Service-role client for the two jobs that must create Auth users:
 * the first-administrator bootstrap and the administrator's student registrar.
 *
 * Returns null when the key is not configured, so the caller can show an honest
 * setup message instead of failing with a cryptic Auth error. Never import this
 * from a client component: the key must stay on the server.
 */
export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;

  return createSupabaseClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
