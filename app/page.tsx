import { redirect } from "next/navigation";
import { getSessionProfile } from "@/lib/auth";

/**
 * The root route is a router, not a page: after login each role lands on its
 * own dashboard, and an unauthenticated visitor is sent to the login form.
 */
export default async function Home() {
  const { user, profile } = await getSessionProfile();

  if (!user) redirect("/login");
  if (!profile) redirect("/no-profile");

  redirect(`/${profile.role}`);
}
