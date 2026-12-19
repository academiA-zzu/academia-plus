"use client";

import { useEffect, useState } from "react";

/**
 * Ends the signed-in session when the device goes offline.
 *
 * A session cookie can survive a network drop, so without this the browser
 * returns to the same page when the connection comes back. The teacher's rule
 * is stricter: a lost connection closes the session, and the person signs in
 * again.
 *
 * The guard does not clear the cookies itself. It writes a marker cookie and
 * blocks the screen; on reconnect the middleware sees the marker, calls
 * Supabase signOut (which revokes the refresh token), and redirects to the
 * sign-in page. That keeps the revocation on the server instead of trusting
 * the browser alone.
 *
 * The browser's online/offline event is the fast path. A small heartbeat covers
 * the other case — Wi-Fi still associated but the internet is gone, where
 * navigator.onLine can stay true.
 */
export function SessionGuard() {
  const [offline, setOffline] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let dropped = false;
    let redirecting = false;

    const closeSession = () => {
      if (dropped) return;
      dropped = true;

      // Long enough to outlive a closed laptop; the middleware deletes it.
      document.cookie =
        "academia_offline_logout=1; Path=/; Max-Age=34560000; SameSite=Lax";
      setOffline(true);
    };

    const reconnect = () => {
      if (!dropped || redirecting) return;
      redirecting = true;
      // The middleware signs out on this request and sends us to /signin.
      window.location.replace("/signin?reason=offline");
    };

    const probe = async () => {
      const controller = new AbortController();
      const timer = window.setTimeout(() => controller.abort(), 6000);
      try {
        const response = await fetch(`/api/health?t=${Date.now()}`, {
          cache: "no-store",
          signal: controller.signal,
        });
        return response.ok;
      } catch {
        return false;
      } finally {
        window.clearTimeout(timer);
      }
    };

    const check = async () => {
      if (!navigator.onLine) {
        closeSession();
        return;
      }

      if (!(await probe())) {
        closeSession();
        return;
      }

      // The probe only runs while the overlay is up when the browser never
      // fired "online" (for example, the Wi-Fi stayed connected).
      if (dropped) reconnect();
    };

    const onOffline = () => closeSession();
    const onOnline = () => {
      // "online" can fire before the first request actually succeeds, so probe
      // once and let check() decide whether to leave the overlay.
      void check();
    };

    if (!navigator.onLine) closeSession();

    window.addEventListener("offline", onOffline);
    window.addEventListener("online", onOnline);
    const interval = window.setInterval(check, 12000);
    setReady(true);

    return () => {
      window.removeEventListener("offline", onOffline);
      window.removeEventListener("online", onOnline);
      window.clearInterval(interval);
    };
  }, []);

  return (
    <>
      {ready ? <span data-session-guard="ready" hidden /> : null}
      {offline ? (
        <div
          data-testid="offline-logout"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="offline-title"
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-[#0b1f3a]/95 px-5 text-white backdrop-blur-sm"
        >
          <div className="w-full max-w-md text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-base font-bold text-[#0b4a8f]">
              A+
            </div>
            <h2 id="offline-title" className="mt-5 text-xl font-semibold">
              Connection lost
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-white/80">
              For your security, this session has been closed. Reconnect to the
              internet and sign in again.
            </p>
            <p
              className="mt-3 text-sm leading-relaxed text-white/70"
              lang="bn"
            >
              ইন্টারনেট সংযোগ বিচ্ছিন্ন হয়েছে — নিরাপত্তার জন্য সেশন বন্ধ করা
              হয়েছে। আবার সংযোগ দিলে নতুন করে লগইন করুন।
            </p>
            <p className="mt-6 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs text-white/70">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-300" />
              Waiting for the connection…
            </p>
          </div>
        </div>
      ) : null}
    </>
  );
}
