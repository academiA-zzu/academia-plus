"use client";

import { Fragment, useMemo, useState } from "react";
import { Badge, compactField } from "@/components/ui";

export type AuditRow = {
  id: string;
  created_at: string;
  action: string;
  entity: string;
  entity_id: string | null;
  actor: string;
  after: Record<string, unknown> | null;
};

const toneFor = (action: string) =>
  action === "create" ? "good" : action === "delete" ? "bad" : "info";

export function AuditTable({ rows }: { rows: AuditRow[] }) {
  const [query, setQuery] = useState("");
  const [entity, setEntity] = useState("all");
  const [action, setAction] = useState("all");
  const [open, setOpen] = useState<string | null>(null);

  const entities = useMemo(
    () => Array.from(new Set(rows.map((row) => row.entity))).sort(),
    [rows],
  );
  const actions = useMemo(
    () => Array.from(new Set(rows.map((row) => row.action))).sort(),
    [rows],
  );

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return rows.filter((row) => {
      if (entity !== "all" && row.entity !== entity) return false;
      if (action !== "all" && row.action !== action) return false;
      if (!needle) return true;
      return [row.actor, row.entity, row.entity_id, row.action]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(needle));
    });
  }, [rows, query, entity, action]);

  return (
    <div>
      <div className="flex flex-wrap items-end gap-3 border-b border-[#eef0f3] pb-3">
        <div className="min-w-[200px] flex-1">
          <label className="sr-only" htmlFor="audit-search">
            Search the trail
          </label>
          <input
            id="audit-search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search actor, table or id…"
            className={compactField}
          />
        </div>
        <select
          aria-label="Filter by table"
          value={entity}
          onChange={(event) => setEntity(event.target.value)}
          className={`${compactField} w-auto`}
        >
          <option value="all">All tables</option>
          {entities.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by action"
          value={action}
          onChange={(event) => setAction(event.target.value)}
          className={`${compactField} w-auto`}
        >
          <option value="all">All actions</option>
          {actions.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
        <p className="tabular pb-1 text-[11px] text-[#64748b]">
          {filtered.length} of {rows.length}
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-[#e5e7eb]">
              <th className="py-2 pr-3 text-[10.5px] font-semibold uppercase tracking-wider text-[#64748b]">
                When
              </th>
              <th className="py-2 pr-3 text-[10.5px] font-semibold uppercase tracking-wider text-[#64748b]">
                Who
              </th>
              <th className="py-2 pr-3 text-[10.5px] font-semibold uppercase tracking-wider text-[#64748b]">
                Action
              </th>
              <th className="py-2 pr-3 text-[10.5px] font-semibold uppercase tracking-wider text-[#64748b]">
                Table
              </th>
              <th className="py-2 pr-3 text-[10.5px] font-semibold uppercase tracking-wider text-[#64748b]">
                Record
              </th>
              <th className="py-2 text-right text-[10.5px] font-semibold uppercase tracking-wider text-[#64748b]">
                Detail
              </th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((row) => (
              <Fragment key={row.id}>
                <tr className="border-b border-[#f1f5f9] align-top last:border-0">
                  <td className="tabular whitespace-nowrap py-2.5 pr-3 text-[10.5px] text-[#64748b]">
                    {new Intl.DateTimeFormat("en-GB", {
                      timeZone: "Asia/Shanghai",
                      day: "2-digit",
                      month: "short",
                      hour: "2-digit",
                      minute: "2-digit",
                      hour12: false,
                    }).format(new Date(row.created_at))}
                  </td>
                  <td className="py-2.5 pr-3 text-[11.5px] text-[#334155]">
                    {row.actor}
                  </td>
                  <td className="py-2.5 pr-3">
                    <Badge tone={toneFor(row.action)}>{row.action}</Badge>
                  </td>
                  <td className="tabular py-2.5 pr-3 text-[11px] text-[#475569]">
                    {row.entity}
                  </td>
                  <td className="tabular max-w-[160px] truncate py-2.5 pr-3 text-[10.5px] text-[#64748b]">
                    {row.entity_id ?? "—"}
                  </td>
                  <td className="py-2.5 text-right">
                    {row.after ? (
                      <button
                        type="button"
                        onClick={() => setOpen(open === row.id ? null : row.id)}
                        className="text-[11px] font-medium text-[#1d4ed8] hover:underline"
                        aria-expanded={open === row.id}
                      >
                        {open === row.id ? "Hide" : "Show"}
                      </button>
                    ) : (
                      <span className="text-[10.5px] text-[#64748b]">—</span>
                    )}
                  </td>
                </tr>
                {open === row.id && row.after ? (
                  <tr className="border-b border-[#f1f5f9]">
                    <td colSpan={6} className="pb-3 pt-0">
                      <pre className="overflow-x-auto rounded-lg bg-[#0f172a] px-3 py-2.5 text-[10.5px] leading-relaxed text-[#e2e8f0]">
                        {JSON.stringify(row.after, null, 2)}
                      </pre>
                    </td>
                  </tr>
                ) : null}
              </Fragment>
            ))}
            {filtered.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  className="py-8 text-center text-[12px] text-[#64748b]"
                >
                  No entry matches this filter.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
