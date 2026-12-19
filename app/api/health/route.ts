/**
 * Tiny connectivity probe for SessionGuard.
 *
 * It deliberately returns no user data and is not cached: the guard only needs
 * to know whether the Next.js server is reachable again after a dropped
 * connection. It is excluded from the session middleware so the 12-second
 * heartbeat does not refresh or query the Supabase session each time; the
 * navigation that follows the probe is what closes the session.
 */
export const dynamic = "force-dynamic";

export function GET() {
  return new Response("ok", {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}
