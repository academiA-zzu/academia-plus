import { requireRole } from "@/lib/auth";
import { StaffShell } from "@/components/StaffShell";
import { Badge, Card, EmptyState, Stat } from "@/components/ui";
import { adminGroups, adminLinks } from "@/lib/staff-nav";
import { formatStamp } from "@/lib/staff";
import { aiConfigured, aiModel } from "@/lib/ai";

type AiRow = {
  id: string;
  user_id: string | null;
  kind: string;
  model: string | null;
  prompt_tokens: number | null;
  completion_tokens: number | null;
  latency_ms: number | null;
  status: string;
  error: string | null;
  created_at: string;
};

const statusTone = {
  ok: "good",
  fallback: "warn",
  error: "bad",
} as const;

export default async function AdminAiPage() {
  const { supabase, profile } = await requireRole("admin");

  const { data, error } = await supabase
    .from("ai_requests")
    .select(
      "id, user_id, kind, model, prompt_tokens, completion_tokens, latency_ms, status, error, created_at",
    )
    .order("created_at", { ascending: false })
    .limit(150);
  const rows = (data ?? []) as AiRow[];

  const userIds = Array.from(
    new Set(rows.map((row) => row.user_id).filter(Boolean)),
  ) as string[];
  const { data: people } = userIds.length
    ? await supabase
        .from("profiles")
        .select("id, full_name, email, role")
        .in("id", userIds)
    : { data: [] as { id: string; full_name: string | null; email: string; role: string }[] };
  const personById = new Map(
    (
      (people ?? []) as {
        id: string;
        full_name: string | null;
        email: string;
        role: string;
      }[]
    ).map((person) => [person.id, person]),
  );

  const ok = rows.filter((row) => row.status === "ok").length;
  const fallback = rows.filter((row) => row.status === "fallback").length;
  const failed = rows.filter((row) => row.status === "error").length;
  const latencies = rows
    .map((row) => row.latency_ms)
    .filter((value): value is number => typeof value === "number");
  const averageLatency =
    latencies.length > 0
      ? Math.round(
          latencies.reduce((sum, value) => sum + value, 0) / latencies.length,
        )
      : null;
  const slow = latencies.filter((value) => value > 5000).length;
  const tokenTotal = rows.reduce(
    (sum, row) =>
      sum +
      (row.prompt_tokens ?? 0) +
      (row.completion_tokens ?? 0),
    0,
  );

  const byKind = new Map<string, { total: number; ok: number; slow: number }>();
  for (const row of rows) {
    const entry = byKind.get(row.kind) ?? { total: 0, ok: 0, slow: 0 };
    entry.total += 1;
    if (row.status === "ok") entry.ok += 1;
    if ((row.latency_ms ?? 0) > 5000) entry.slow += 1;
    byKind.set(row.kind, entry);
  }

  const configured = aiConfigured();
  const timeoutMs = Number(process.env.AI_TIMEOUT_MS ?? 5000);

  return (
    <StaffShell
      profile={profile}
      area="Administration"
      links={adminLinks}
      groups={adminGroups}
      title="AI usage monitor"
      subtitle="Server-side AI calls logged in ai_requests: status, latency against the 5-second target, model and token usage."
      current="/admin/ai"
      badge="Administrator"
    >
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat
          label="Requests shown"
          value={rows.length}
          hint="Newest 150 attempts"
        />
        <Stat
          label="Answered"
          value={ok}
          tone={ok > 0 ? "good" : "neutral"}
          hint={`${fallback} fallback · ${failed} error`}
        />
        <Stat
          label="Average latency"
          value={averageLatency === null ? "—" : `${averageLatency} ms`}
          tone={
            averageLatency === null
              ? "neutral"
              : averageLatency <= 5000
                ? "good"
                : "warn"
          }
          hint={`${slow} over 5 s`}
        />
        <Stat label="Tokens logged" value={tokenTotal} hint="Prompt + completion" />
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-5">
          <Card title="Recent AI requests" bodyClassName="overflow-x-auto">
            {error ? (
              <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11.5px] text-amber-900">
                Could not read ai_requests: {error.message}
              </p>
            ) : rows.length === 0 ? (
              <EmptyState title="No AI call logged yet">
                When EMA or another AI-backed feature calls the provider, the
                attempt is written here with its status and latency.
              </EmptyState>
            ) : (
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-[#e5e7eb]">
                    {[
                      "When",
                      "Feature",
                      "Person",
                      "Status",
                      "Latency",
                      "Tokens",
                      "Model / note",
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
                  {rows.map((row) => {
                    const person = row.user_id
                      ? personById.get(row.user_id)
                      : null;
                    const total = (row.prompt_tokens ?? 0) + (row.completion_tokens ?? 0);
                    return (
                      <tr
                        key={row.id}
                        className="border-b border-[#f1f5f9] align-top last:border-0"
                      >
                        <td className="tabular whitespace-nowrap py-2.5 pr-3 text-[10.5px] text-[#64748b]">
                          {formatStamp(row.created_at)}
                        </td>
                        <td className="py-2.5 pr-3 text-[11px] text-[#334155]">
                          {row.kind}
                        </td>
                        <td className="py-2.5 pr-3 text-[11px] text-[#334155]">
                          {person ? (
                            <>
                              <span className="block font-medium">
                                {person.full_name ?? person.email}
                              </span>
                              <span className="text-[10px] text-[#64748b]">
                                {person.role}
                              </span>
                            </>
                          ) : (
                            <span className="text-[#64748b]">System</span>
                          )}
                        </td>
                        <td className="py-2.5 pr-3">
                          <Badge
                            tone={
                              statusTone[row.status as keyof typeof statusTone] ??
                              "neutral"
                            }
                          >
                            {row.status}
                          </Badge>
                        </td>
                        <td className="tabular py-2.5 pr-3 text-[11px] text-[#475569]">
                          {row.latency_ms === null ? "—" : `${row.latency_ms} ms`}
                        </td>
                        <td className="tabular py-2.5 pr-3 text-[11px] text-[#475569]">
                          {total || "—"}
                        </td>
                        <td className="max-w-[240px] py-2.5 text-[10.5px] leading-snug text-[#64748b]">
                          {row.model ?? "—"}
                          {row.error ? (
                            <span className="mt-0.5 block break-words text-amber-800">
                              {row.error}
                            </span>
                          ) : null}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </Card>
        </div>

        <div className="space-y-5">
          <Card title="Provider configuration">
            <dl className="space-y-2 text-[11.5px]">
              <div className="flex items-center justify-between gap-2">
                <dt className="text-[#64748b]">Server key</dt>
                <dd>
                  {configured ? (
                    <Badge tone="good">Configured</Badge>
                  ) : (
                    <Badge tone="warn">Missing</Badge>
                  )}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-[#64748b]">Model</dt>
                <dd className="font-medium text-[#1e293b]">{aiModel()}</dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-[#64748b]">Timeout</dt>
                <dd className="tabular font-medium text-[#1e293b]">
                  {timeoutMs} ms
                </dd>
              </div>
            </dl>
            <p className="mt-3 text-[10.5px] leading-relaxed text-[#64748b]">
              The AI key stays server-side. Requests use a hard timeout and at
              most one retry; a timeout or provider error returns the rule-based
              fallback and is still logged here.
            </p>
          </Card>

          <Card title="By feature">
            {byKind.size === 0 ? (
              <p className="text-[11.5px] text-[#64748b]">No data yet.</p>
            ) : (
              <ul className="space-y-2.5">
                {Array.from(byKind.entries()).map(([kind, entry]) => (
                  <li key={kind} className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-[11.5px] font-medium text-[#1e293b]">
                        {kind}
                      </p>
                      <p className="text-[10px] text-[#64748b]">
                        {entry.total} calls · {entry.slow} over 5 s
                      </p>
                    </div>
                    <Badge tone={entry.ok > 0 ? "good" : "warn"}>
                      {entry.ok}/{entry.total} ok
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </StaffShell>
  );
}
