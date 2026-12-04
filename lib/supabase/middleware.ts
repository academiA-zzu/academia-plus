import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

type CookieToSet = { name: string; value: string; options: CookieOptions };

const PROTECTED = ["/student", "/faculty", "/admin", "/account"];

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

  // The welcome screen is the way in, so a bare /signin is only ever a refresh
  // or a bookmark: send it back to "/". The wordmark links to /signin?from=welcome
  // (the flag is dropped as soon as the page mounts), real deep links (?u=...),
  // the error round trip (?error=...) and ?next= keep their address.
  if (
    pathname === "/signin" &&
    !searchParams.get("u") &&
    !searchParams.get("error") &&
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
