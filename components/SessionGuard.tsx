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
          className="offline-stage fixed inset-0 z-[9999] flex items-center justify-center overflow-y-auto px-4 py-6 text-white"
        >
          <div className="relative w-full max-w-md rounded-[28px] border border-white/10 bg-[#071426]/85 p-6 text-center shadow-[0_32px_80px_-30px_rgba(0,0,0,0.75)] backdrop-blur-xl sm:p-7">
            <div
              aria-hidden
              className="offline-float mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-white/15 bg-white/[0.07] text-[26px] shadow-[0_0_38px_-10px_rgba(52,211,153,0.55)]"
            >
              🛰️
            </div>

            {/* A tiny self-contained "link down" console. Purely decorative:
                the title and paragraphs below carry the actual message, so
                nothing here needs a translation or a screen-reader label. */}
            <div
              aria-hidden
              className="offline-terminal relative mx-auto mt-4 w-full max-w-[19rem] overflow-hidden rounded-2xl border border-emerald-300/15 bg-[#030d19]/90 text-left shadow-[0_18px_50px_-26px_rgba(16,185,129,0.65)]"
            >
              <span className="offline-scan pointer-events-none absolute inset-x-0 top-0 h-10 bg-gradient-to-b from-transparent via-emerald-300/15 to-transparent" />
              <div className="flex items-center gap-1.5 border-b border-white/10 px-3.5 py-2.5">
                <span className="h-2 w-2 rounded-full bg-red-400/80" />
                <span className="h-2 w-2 rounded-full bg-amber-300/80" />
                <span className="h-2 w-2 rounded-full bg-emerald-400/80" />
                <span className="ml-2 font-mono text-[9px] uppercase tracking-[0.2em] text-white/35">
                  AcademiA+
                </span>
                <span className="ml-auto font-mono text-[10px] text-white/35">
                  🔒
                </span>
              </div>
              <div className="relative space-y-1.5 px-4 py-3 font-mono text-[11px] leading-relaxed text-emerald-300/85">
                <p className="flex items-center gap-2">
                  <span className="text-white/35">$</span>
                  <span className="tracking-[0.22em] text-emerald-300/55">
                    ▰▰▰▱▱▱
                  </span>
                  <span className="text-red-300">✕</span>
                </p>
                <p className="flex items-center gap-2">
                  <span className="text-amber-300">!</span>
                  <span className="offline-flicker text-amber-300/90">
                    [ 🔒 0x00 ]
                  </span>
                </p>
                <p className="flex items-center gap-2">
                  <span className="text-white/35">$</span>
                  <span className="offline-progress inline-block h-1.5 w-24 overflow-hidden rounded-full bg-white/10">
                    <span className="offline-progress-bar block h-full w-1/2 rounded-full bg-emerald-300/80" />
                  </span>
                </p>
                <p className="flex items-center gap-2">
                  <span className="text-white/35">$</span>
                  <span className="offline-cursor inline-block h-3.5 w-2 rounded-[2px] bg-emerald-300/90 align-middle" />
                </p>
              </div>
            </div>

            <h2
              id="offline-title"
              className="mt-5 text-[22px] font-semibold tracking-[-0.02em]"
            >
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
