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

/**
 * Refreshes the session on every request and blocks the role areas for anyone
 * who is not signed in. This is the first line of defence; requireRole() in
 * lib/auth.ts is the second, and Row Level Security is the third.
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

    // Belt and braces: remove every Supabase auth cookie (including chunks).
    request.cookies
      .getAll()
      .filter(
        (cookie) =>
          cookie.name.startsWith("sb-") &&
          cookie.name.includes("-auth-token"),
      )
      .forEach((cookie) =>
        redirect.cookies.set(cookie.name, "", { path: "/", maxAge: 0 }),
      );

    redirect.cookies.set(OFFLINE_MARKER, "", { path: "/", maxAge: 0 });
    return redirect;
  }

  if (offlineMarker) {
    response.cookies.set(OFFLINE_MARKER, "", { path: "/", maxAge: 0 });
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
