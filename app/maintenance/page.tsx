import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getSessionProfile } from "@/lib/auth";
import { signOut } from "@/app/login/actions";
import { SessionGuard } from "@/components/SessionGuard";
import { Card } from "@/components/ui";

export const dynamic = "force-dynamic";

const DEFAULT_MESSAGE =
  "AcademiA+ is briefly unavailable for maintenance. Please check back soon.";

export default async function MaintenancePage() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("platform_settings")
    .select("maintenance_mode, maintenance_message, updated_at")
    .eq("id", true)
    .maybeSingle();

  const row = data as {
    maintenance_mode: boolean;
    maintenance_message: string;
    updated_at: string;
  } | null;

  const { user, profile } = await getSessionProfile();
  const active = Boolean(row?.maintenance_mode);
  const message = row?.maintenance_message?.trim() || DEFAULT_MESSAGE;

  return (
    <main className="app-canvas flex min-h-screen items-center justify-center px-4 py-10 text-[#0f172a]">
      <SessionGuard />
      <div className="w-full max-w-lg">
        <div className="mb-4 flex items-center gap-2.5">
          <span
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#2563eb] to-[#0b3b9e] text-[13px] font-bold text-white shadow-[0_8px_18px_-10px_rgba(29,78,216,0.9)]"
            dir="ltr"
          >
            A+
          </span>
          <span className="text-[16px] font-semibold tracking-[-0.02em]">
            AcademiA+
          </span>
        </div>
        <Card title={active ? "Scheduled maintenance" : "All systems running"}>
          {active ? (
            <>
              <p className="whitespace-pre-wrap text-[13px] leading-relaxed text-[#334155]">
                {message}
              </p>
              <p className="mt-3 text-[11px] leading-relaxed text-[#64748b]">
                Signed-in students and faculty are held on this page while
                maintenance is on. Administrators keep access to the
                administration console. When maintenance ends, reload the page
                to continue.
              </p>
            </>
          ) : (
            <p className="text-[13px] leading-relaxed text-[#334155]">
              Maintenance mode is off. The campus platform is available
              normally.
            </p>
          )}

          <div className="mt-4 flex flex-wrap items-center gap-3 text-[12px]">
            {profile?.role === "admin" ? (
              <Link
                href="/admin/system"
                className="inline-flex items-center justify-center rounded-xl bg-[#1d4ed8] px-3.5 py-2.5 text-[12px] font-semibold text-white shadow-[0_6px_16px_-10px_rgba(29,78,216,0.85)] transition hover:-translate-y-px hover:bg-[#1a44c2]"
              >
                Open system health
              </Link>
            ) : null}
            {user && !(active && profile?.role !== "admin") ? (
              <Link
                href={profile ? `/${profile.role}` : "/no-profile"}
                className="font-medium text-[#1d4ed8] hover:underline"
              >
                Go to my dashboard
              </Link>
            ) : null}
            {!user ? (
              <Link
                href="/"
                className="font-medium text-[#1d4ed8] hover:underline"
              >
                Back to welcome
              </Link>
            ) : null}
            {user && active && profile?.role !== "admin" ? (
              <form action={signOut}>
                <button
                  type="submit"
                  className="rounded-xl border border-[#dfe6f0] bg-white px-3.5 py-2.5 font-semibold text-[#475569] transition hover:bg-[#f8fafc]"
                >
                  Sign out
                </button>
              </form>
            ) : null}
          </div>
        </Card>
      </div>
    </main>
  );
}
