import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

type CookieToSet = { name: string; value: string; options: CookieOptions };

const PROTECTED = ["/student", "/faculty", "/admin", "/account"];

/**
 * Written by SessionGuard when the device goes offline. On the first request
 * after reconnecting it closes the session before any protected page is
 * rendered, so a dropped connection cannot silently resume the old screen.
 */
const OFFLINE_MARKER = "academia_offline_logout";

type Control = {
  role: string | null;
  sessionRevokedAt: string | null;
  mustChangePassword: boolean;
  isActive: boolean;
};

function clearAuthCookies(
  request: NextRequest,
  redirect: NextResponse,
  extraName?: string,
) {
  request.cookies
    .getAll()
    .filter(
      (cookie) =>
        cookie.name.startsWith("sb-") && cookie.name.includes("-auth-token"),
    )
    .forEach((cookie) =>
      redirect.cookies.set(cookie.name, "", { path: "/", maxAge: 0 }),
    );
  if (extraName) {
    redirect.cookies.set(extraName, "", { path: "/", maxAge: 0 });
  }
}

/**
 * Refreshes the session on every request and blocks the role areas for anyone
 * who is not signed in. This is the first line of defence; requireRole() in
 * lib/auth.ts is the second, and Row Level Security is the third.
 *
 * It also enforces:
 *   * forced sign-out (profiles.session_revoked_at newer than last sign-in)
 *   * forced password change (profiles.must_change_password)
 *   * maintenance mode (platform_settings.maintenance_mode), admin exempt
 */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet: CookieToSet[]) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  // Do not remove: getUser() is what rotates the token.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname, searchParams } = request.nextUrl;

  const redirectWithCookies = (url: URL, extraCookieToClear?: string) => {
    const redirect = NextResponse.redirect(url);
    response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
    clearAuthCookies(request, redirect, extraCookieToClear);
    return redirect;
  };

  // A lost connection ends the session. If a user is still present, revoke the
  // refresh token (global signOut) and send them to the sign-in screen with the
  // reason. If there is no user, the marker is stale: clear it so it cannot
  // block the next successful sign-in.
  const offlineMarker = request.cookies.get(OFFLINE_MARKER)?.value === "1";
  if (offlineMarker && user) {
    try {
      // Revoke the refresh token so the session cannot be reused.
      await supabase.auth.signOut();
    } catch {
      // Even if Supabase Auth is briefly unreachable, the browser must not
      // keep a signed-in cookie: the redirect below clears it explicitly.
    }

    const url = request.nextUrl.clone();
    url.pathname = "/signin";
    url.search = "";
    url.searchParams.set("reason", "offline");

    const redirect = NextResponse.redirect(url);
    response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
    clearAuthCookies(request, redirect, OFFLINE_MARKER);
    return redirect;
  }

  if (offlineMarker) {
    response.cookies.set(OFFLINE_MARKER, "", { path: "/", maxAge: 0 });
  }

  // Signed-in profile controls. New columns and tables come from
  // db/admin-operations.sql; until that migration runs the queries fall back
  // so the existing console keeps working.
  if (user) {
    let control: Control = {
      role: null,
      sessionRevokedAt: null,
      mustChangePassword: false,
      isActive: true,
    };
    // The profile controls and the platform flag are independent reads; asking
    // for them together saves one Supabase round trip on every signed-in
    // navigation.
    const [withFlags, settings] = await Promise.all([
      supabase
        .from("profiles")
        .select("role, session_revoked_at, must_change_password, is_active")
        .eq("id", user.id)
        .maybeSingle(),
      supabase
        .from("platform_settings")
        .select("maintenance_mode")
        .eq("id", true)
        .maybeSingle(),
    ]);

    if (!withFlags.error && withFlags.data) {
      const row = withFlags.data as {
        role: string | null;
        session_revoked_at: string | null;
        must_change_password: boolean | null;
        is_active: boolean | null;
      };
      control = {
        role: row.role,
        sessionRevokedAt: row.session_revoked_at ?? null,
        mustChangePassword: Boolean(row.must_change_password),
        isActive: row.is_active !== false,
      };
    } else if (withFlags.error) {
      // Older schema before the admin migration: fall back to the columns that
      // already existed.
      const fallback = await supabase
        .from("profiles")
        .select("role, is_active")
        .eq("id", user.id)
        .maybeSingle();
      const fallbackRow = fallback.data as {
        role: string | null;
        is_active: boolean | null;
      } | null;
      control.role = fallbackRow?.role ?? null;
      control.isActive = fallbackRow?.is_active !== false;
    }

    // Disabled accounts: a deactivated person is signed out at once and cannot
    // keep using an older session. Accounts that still have no profile row are
    // left for the pages to send to /no-profile.
    if (!control.isActive) {
      try {
        await supabase.auth.signOut();
      } catch {
        // The redirect still clears the browser cookies below.
      }
      const url = request.nextUrl.clone();
      url.pathname = "/signin";
      url.search = "";
      url.searchParams.set("reason", "disabled");
      return redirectWithCookies(url);
    }

    // Forced sign-out: reject any session issued before the revocation stamp.
    const revokedAt = control.sessionRevokedAt;
    const lastSignIn = user.last_sign_in_at;
    if (
      revokedAt &&
      (!lastSignIn ||
        new Date(lastSignIn).getTime() < new Date(revokedAt).getTime())
    ) {
      try {
        await supabase.auth.signOut();
      } catch {
        // The redirect still clears the browser cookies below.
      }
      const url = request.nextUrl.clone();
      url.pathname = "/signin";
      url.search = "";
      url.searchParams.set("reason", "revoked");
      return redirectWithCookies(url);
    }

    // Maintenance mode: administrators keep working; everyone else is parked
    // on the maintenance notice. The health endpoint stays reachable so the
    // offline guard does not mistake maintenance for a lost connection.
    const maintenance =
      !settings.error &&
      Boolean(
        (settings.data as { maintenance_mode?: boolean } | null)
          ?.maintenance_mode,
      );

    if (
      maintenance &&
      control.role !== "admin" &&
      pathname !== "/maintenance" &&
      !pathname.startsWith("/api/") &&
      !pathname.startsWith("/_next/")
    ) {
      const url = request.nextUrl.clone();
      url.pathname = "/maintenance";
      url.search = "";
      const redirect = NextResponse.redirect(url);
      response.cookies
        .getAll()
        .forEach((cookie) => redirect.cookies.set(cookie));
      return redirect;
    }

    // Forced password change: keep the person on the password screen until they
    // choose a new password. Only GET/HEAD navigations are redirected so a
    // server action such as Sign out still runs.
    if (
      control.mustChangePassword &&
      (request.method === "GET" || request.method === "HEAD") &&
      pathname !== "/maintenance" &&
      !pathname.startsWith("/account/password") &&
      !pathname.startsWith("/api/") &&
      !pathname.startsWith("/_next/")
    ) {
      const url = request.nextUrl.clone();
      url.pathname = "/account/password";
      url.search = "";
      url.searchParams.set("required", "1");
      const redirect = NextResponse.redirect(url);
      response.cookies
        .getAll()
        .forEach((cookie) => redirect.cookies.set(cookie));
      return redirect;
    }
  }

  // The welcome screen is the way in, so a bare /signin is only ever a refresh
  // or a bookmark: send it back to "/". The wordmark links to /signin?from=welcome
  // (the flag is dropped as soon as the page mounts), real deep links (?u=...),
  // the error round trip (?error=...) and ?next= keep their address.
  if (
    pathname === "/signin" &&
    !searchParams.get("u") &&
    !searchParams.get("error") &&
    !searchParams.get("reason") &&
    !searchParams.get("next") &&
    !searchParams.get("from")
  ) {
    const url = request.nextUrl.clone();
    url.pathname = "/";
    url.search = "";
    return NextResponse.redirect(url);
  }

  if (!user && PROTECTED.some((p) => pathname.startsWith(p))) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  // The sign-in is one screen at /signin, so /login only carries its query
  // along. Old links and the ?next= above keep working.
  if (pathname === "/login") {
    const url = request.nextUrl.clone();
    url.pathname = "/signin";
    return NextResponse.redirect(url);
  }

  return response;
}
