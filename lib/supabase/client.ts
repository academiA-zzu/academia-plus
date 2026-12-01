import { createBrowserClient } from "@supabase/ssr";

/**
 * Browser client. Only the anon key is used here — it is safe to ship because
 * Row Level Security decides what the signed-in person may read.
 */
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  );
}
