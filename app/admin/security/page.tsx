import { requireRole } from "@/lib/auth";
import { StaffShell } from "@/components/StaffShell";
import { Badge, Card, EmptyState, Stat } from "@/components/ui";
import { ActionButton, ActionForm } from "@/components/StaffForms";
import { adminGroups, adminLinks } from "@/lib/staff-nav";
import { formatStamp } from "@/lib/staff";
import { createAdminClient } from "@/lib/supabase/admin";
import { clearAllLoginLockouts, clearLoginLockout } from "./actions";

type Attempt = { bucket_key: string; created_at: string };

const WINDOW_SECONDS = 15 * 60;
const LIMIT = 10;

export default async function AdminSecurityPage() {
  const { profile } = await requireRole("admin");

  const admin = createAdminClient();
  let attempts: Attempt[] = [];
  let loadError: string | null = null;

  if (!admin) {
    loadError =
      "SUPABASE_SERVICE_ROLE_KEY is not configured on this server, so the private rate-limit table cannot be read.";
  } else {
    const cutoff = new Date(Date.now() - WINDOW_SECONDS * 1000).toISOString();
    const { data, error } = await admin
      .from("rate_limit_events")
      .select("bucket_key, created_at")
      .like("bucket_key", "login:%")
      .gte("created_at", cutoff)
      .order("created_at", { ascending: true })
      .limit(5000);
    if (error) loadError = error.message;
    attempts = (data ?? []) as Attempt[];
  }

  const grouped = new Map<string, string[]>();
  for (const row of attempts) {
    const list = grouped.get(row.bucket_key) ?? [];
    list.push(row.created_at);
    grouped.set(row.bucket_key, list);
  }

  const entries = Array.from(grouped.entries())
    .map(([bucket, times]) => {
      const locked = times.length >= LIMIT;
      const unlockIndex = Math.max(0, times.length - LIMIT);
      const unlockAt = new Date(
        new Date(times[unlockIndex]).getTime() + WINDOW_SECONDS * 1000,
      );
      return {
        bucket,
        count: times.length,
        first: times[0],
        last: times[times.length - 1],
        locked,
        unlockAt: locked ? unlockAt : null,
      };
    })
    .sort((a, b) =>
      a.locked === b.locked
        ? b.count - a.count
        : Number(b.locked) - Number(a.locked),
    );

  const lockedCount = entries.filter((entry) => entry.locked).length;
  const lockedEvents = entries
    .filter((entry) => entry.locked)
    .reduce((sum, entry) => sum + entry.count, 0);

  return (
    <StaffShell
      profile={profile}
      area="Administration"
      links={adminLinks}
      groups={adminGroups}
      title="Login lockout manager"
      subtitle={`Active sign-in attempts in the last ${WINDOW_SECONDS / 60} minutes. The app allows ${LIMIT} attempts per identifier before a temporary lock.`}
      current="/admin/security"
      badge="Administrator"
    >
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Tracked identifiers" value={entries.length} />
        <Stat
          label="Locked now"
          value={lockedCount}
          tone={lockedCount > 0 ? "bad" : "good"}
          hint="10 or more attempts in 15 min"
        />
        <Stat label="Attempts in locked buckets" value={lockedEvents} />
        <Stat
          label="Active attempts"
          value={attempts.length}
          hint="Last 15-minute window"
        />
      </div>

      <div className="mt-5">
        <Card
          title="Identifiers with recent attempts"
          action={
            attempts.length > 0 ? (
              <ActionForm
                action={clearAllLoginLockouts}
                label="Clear all login attempts"
                pendingLabel="Clearing…"
                variant="quiet"
              >
                <span className="sr-only">
                  Clear all lockout counters in the login limiter.
                </span>
              </ActionForm>
            ) : null
          }
        >
          {loadError ? (
            <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[12px] text-amber-900">
              {loadError}
            </p>
          ) : entries.length === 0 ? (
            <EmptyState title="No recent sign-in attempts">
              The login limiter has no events in the current 15-minute window.
              Failed attempts are counted per email or roll number before a
              password check.
            </EmptyState>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-[#e5e7eb]">
                    {[
                      "Identifier bucket",
                      "Attempts",
                      "First attempt",
                      "Latest attempt",
                      "State",
                      "Action",
                    ].map((heading) => (
                      <th
                        key={heading}
                        className="py-2 pr-3 text-[10.5px] font-semibold uppercase tracking-wider text-[#64748b]"
                      >
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {entries.map((entry) => (
                    <tr
                      key={entry.bucket}
                      className="border-b border-[#f1f5f9] align-top last:border-0"
                    >
                      <td className="tabular max-w-[280px] truncate py-2.5 pr-3 text-[11.5px] text-[#1e293b]">
                        {entry.bucket}
                      </td>
                      <td className="tabular py-2.5 pr-3 text-[11.5px] font-medium text-[#334155]">
                        {entry.count}
                      </td>
                      <td className="tabular py-2.5 pr-3 text-[10.5px] text-[#64748b]">
                        {formatStamp(entry.first)}
                      </td>
                      <td className="tabular py-2.5 pr-3 text-[10.5px] text-[#64748b]">
                        {formatStamp(entry.last)}
                      </td>
                      <td className="py-2.5 pr-3">
                        {entry.locked ? (
                          <div>
                            <Badge tone="bad">Locked</Badge>
                            <p className="mt-1 text-[10px] text-[#64748b]">
                              Unlocks after{" "}
                              {entry.unlockAt
                                ? formatStamp(entry.unlockAt.toISOString())
                                : "—"}{" "}
                              if no new attempts
                            </p>
                          </div>
                        ) : (
                          <Badge tone="neutral">Counting</Badge>
                        )}
                      </td>
                      <td className="py-2.5">
                        <ActionButton
                          action={clearLoginLockout}
                          label="Clear"
                          tone={entry.locked ? "danger" : "quiet"}
                          hidden={{ bucket_key: entry.bucket }}
                          confirm={
                            entry.locked
                              ? `Clear all login attempts for ${entry.bucket}?`
                              : undefined
                          }
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>

      <div className="mt-4 rounded-xl border border-[#e5e7eb] bg-white p-4 text-[11.5px] leading-relaxed text-[#475569]">
        Clearing a lockout removes only the sign-in attempts for that
        identifier. It does not change the person&apos;s password or active
        sessions. For account-wide sign-out and password reset, open the
        person&apos;s Account 360 page from{" "}
        <a
          href="/admin/people"
          className="font-medium text-[#1d4ed8] hover:underline"
        >
          People
        </a>
        .
      </div>
    </StaffShell>
  );
}
