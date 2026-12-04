import { redirect } from "next/navigation";

/**
 * The old three-page flow used /login for the role and credential steps. The
 * sign-in is one screen now, so this route only forwards the query along —
 * old links, bookmarks and the middleware's ?next= keep working.
 */
export default async function LoginRedirect({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const search = new URLSearchParams();

  for (const [key, value] of Object.entries(params)) {
    if (typeof value === "string") search.set(key, value);
  }

  const query = search.toString();
  redirect(query ? `/signin?${query}` : "/signin");
}
