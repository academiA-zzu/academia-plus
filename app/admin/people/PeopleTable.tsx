"use client";

import { useActionState, useMemo, useState } from "react";
import { Badge, compactField } from "@/components/ui";
import { ActionButton } from "@/components/StaffForms";
import { togglePersonActive, updatePersonRole } from "../actions";

export type PersonRow = {
  id: string;
  full_name: string | null;
  email: string;
  role: string;
  student_no: string | null;
  staff_no: string | null;
  department: string | null;
  university: string | null;
  is_active: boolean;
};

const roles = [
  { value: "all", label: "Everyone" },
  { value: "student", label: "Students" },
  { value: "faculty", label: "Faculty" },
  { value: "admin", label: "Admins" },
] as const;

function RoleChange({
  personId,
  role,
  disabled,
}: {
  personId: string;
  role: string;
  disabled: boolean;
}) {
  const [state, formAction, pending] = useActionState<
    { ok: boolean; message: string } | null,
    FormData
  >(async (_previous, formData) => updatePersonRole(formData), null);

  return (
    <form action={formAction} className="min-w-[104px]">
      <input type="hidden" name="id" value={personId} />
      {/* Keyed on the stored role: an uncontrolled select keeps whatever the
          browser holds, so without the key a refresh left the old role on
          screen and it looked as if the save had not happened. */}
      <select
        key={role}
        name="role"
        defaultValue={role}
        disabled={pending || disabled}
        onChange={(event) => event.currentTarget.form?.requestSubmit()}
        className={`${compactField} ${disabled ? "opacity-60" : ""}`}
        aria-label="Role"
      >
        <option value="student">Student</option>
        <option value="faculty">Faculty</option>
        <option value="admin">Admin</option>
      </select>
      <button type="submit" className="sr-only">
        Save role
      </button>
      {state ? (
        <span
          className={`mt-1 block text-[10px] ${
            state.ok ? "text-emerald-700" : "text-red-700"
          }`}
        >
          {state.message}
        </span>
      ) : null}
    </form>
  );
}

export function PeopleTable({
  rows,
  selfId,
}: {
  rows: PersonRow[];
  selfId: string;
}) {
  const [query, setQuery] = useState("");
  const [role, setRole] = useState<string>("all");
  const [university, setUniversity] = useState<string>("all");

  const universities = useMemo(() => {
    const set = new Set(
      rows
        .map((row) => row.university)
        .filter((value): value is string => Boolean(value)),
    );
    return Array.from(set).sort();
  }, [rows]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return rows.filter((row) => {
      if (role !== "all" && row.role !== role) return false;
      if (university !== "all" && row.university !== university) return false;
      if (!needle) return true;
      return [
        row.full_name,
        row.email,
        row.student_no,
        row.staff_no,
        row.department,
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(needle));
    });
  }, [rows, query, role, university]);

  return (
    <div>
      <div className="flex flex-wrap items-end gap-3 border-b border-[#eef0f3] pb-3">
        <div className="min-w-[220px] flex-1">
          <label className="sr-only" htmlFor="people-search">
            Search people
          </label>
          <input
            id="people-search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search name, email or ID…"
            className={compactField}
          />
        </div>
        <div>
          <label className="sr-only" htmlFor="people-role">
            Filter by role
          </label>
          <select
            id="people-role"
            value={role}
            onChange={(event) => setRole(event.target.value)}
            className={compactField}
          >
            {roles.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="sr-only" htmlFor="people-university">
            Filter by university
          </label>
          <select
            id="people-university"
            value={university}
            onChange={(event) => setUniversity(event.target.value)}
            className={`${compactField} max-w-[240px]`}
          >
            <option value="all">All universities</option>
            {universities.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </div>
        <p className="tabular pb-1 text-[11px] text-[#8a94a3]">
          {filtered.length} of {rows.length}
        </p>
      </div>

      <div className="mt-2 overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-[#e5e7eb]">
              <th className="py-2 pr-3 text-[10.5px] font-semibold uppercase tracking-wider text-[#8a94a3]">
                Person
              </th>
              <th className="py-2 pr-3 text-[10.5px] font-semibold uppercase tracking-wider text-[#8a94a3]">
                University
              </th>
              <th className="py-2 pr-3 text-[10.5px] font-semibold uppercase tracking-wider text-[#8a94a3]">
                ID
              </th>
              <th className="py-2 pr-3 text-[10.5px] font-semibold uppercase tracking-wider text-[#8a94a3]">
                Role
              </th>
              <th className="py-2 pr-3 text-[10.5px] font-semibold uppercase tracking-wider text-[#8a94a3]">
                Status
              </th>
              <th className="py-2 text-right text-[10.5px] font-semibold uppercase tracking-wider text-[#8a94a3]">
                Action
              </th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((row) => {
              const self = row.id === selfId;
              return (
                <tr
                  key={row.id}
                  className="border-b border-[#f1f5f9] align-top last:border-0"
                >
                  <td className="py-2.5 pr-3">
                    <p className="text-[12.5px] font-medium text-[#1e293b]">
                      {row.full_name ?? "Unnamed"}
                      {self ? (
                        <span className="ml-1.5 text-[10px] font-normal text-[#8a94a3]">
                          (you)
                        </span>
                      ) : null}
                    </p>
                    <p className="text-[10.5px] text-[#8a94a3]">{row.email}</p>
                    {row.department ? (
                      <p className="truncate text-[10px] text-[#94a3b8]">
                        {row.department}
                      </p>
                    ) : null}
                  </td>
                  <td className="max-w-[180px] py-2.5 pr-3 text-[11px] leading-snug text-[#475569]">
                    {row.university ?? "—"}
                  </td>
                  <td className="tabular py-2.5 pr-3 text-[11px] text-[#64748b]">
                    {row.student_no ?? row.staff_no ?? "—"}
                  </td>
                  <td className="py-2.5 pr-3">
                    <RoleChange
                      personId={row.id}
                      role={row.role}
                      disabled={self}
                    />
                  </td>
                  <td className="py-2.5 pr-3">
                    {row.is_active ? (
                      <Badge tone="good">Active</Badge>
                    ) : (
                      <Badge tone="neutral">Disabled</Badge>
                    )}
                  </td>
                  <td className="py-2.5 text-right">
                    {self ? (
                      <span className="text-[10.5px] text-[#94a3b8]">—</span>
                    ) : (
                      <ActionButton
                        action={togglePersonActive}
                        label={row.is_active ? "Deactivate" : "Reactivate"}
                        tone={row.is_active ? "danger" : "quiet"}
                        confirm={
                          row.is_active
                            ? `Deactivate ${row.full_name ?? row.email}? They keep their records but cannot sign in.`
                            : undefined
                        }
                        hidden={{
                          id: row.id,
                          is_active: row.is_active ? "false" : "true",
                        }}
                        className="inline-block"
                      />
                    )}
                  </td>
                </tr>
              );
            })}
            {filtered.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  className="py-8 text-center text-[12px] text-[#64748b]"
                >
                  No account matches this filter.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      <p className="mt-3 text-[10.5px] leading-relaxed text-[#94a3b8]">
        Changing a role takes effect on the person&apos;s next request; they are
        sent to the matching area. Deactivating keeps every record — attendance,
        leave, results — and only blocks sign-in. Your own row is read-only here
        so the console cannot lock itself out.
      </p>
    </div>
  );
}
