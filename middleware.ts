import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";
import { isLocale, LOCALE_COOKIE } from "@/lib/locale-codes";

export async function middleware(request: NextRequest) {
  const response = await updateSession(request);

  // ?lang=bn on any address chooses the language for this device and takes the
  // parameter back out, so the link can be shared for one audience without
  // pinning everyone else who opens it. The redirect is what makes the server
  // render the page in the new language on the first paint rather than after a
  // client-side switch.
  const asked = request.nextUrl.searchParams.get("lang");
  if (!isLocale(asked)) return response;

  const cookie = {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
  } as const;

  // updateSession sometimes answers with a redirect of its own (a signed-out
  // visitor asking for /student, a bare /signin). Replacing that with a
  // language redirect would send the visitor to the page they were kept out of,
  // so the cookie goes on the existing answer instead.
  if (response.status >= 300 && response.status < 400) {
    response.cookies.set(LOCALE_COOKIE, asked, cookie);
    return response;
  }

  const url = request.nextUrl.clone();
  url.searchParams.delete("lang");

  const redirect = NextResponse.redirect(url);
  response.cookies
    .getAll()
    .forEach((existing) => redirect.cookies.set(existing));
  redirect.cookies.set(LOCALE_COOKIE, asked, cookie);
  return redirect;
}

export const config = {
  matcher: [
    /*
     * Everything except static files, so the session is refreshed on real
     * navigations only.
     */
    "/((?!_next/static|_next/image|favicon.ico|api/health|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
