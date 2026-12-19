"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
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

const roleOptions = ["student", "faculty", "admin"] as const;

export function PersonRoleForm({
  personId,
  role,
  disabled,
}: {
  personId: string;
  role: string;
  disabled: boolean;
}) {
  const [selected, setSelected] = useState(role);
  const [state, formAction, pending] = useActionState<
    { ok: boolean; message: string } | null,
    FormData
  >(async (_previous, formData) => updatePersonRole(formData), null);

  const promoting = selected === "admin" && role !== "admin";

  return (
    <form action={formAction} className="min-w-[128px] space-y-1.5">
      <input type="hidden" name="id" value={personId} />
      <select
        name="role"
        value={selected}
        disabled={pending || disabled}
        onChange={(event) => setSelected(event.target.value)}
        className={`${compactField} ${disabled ? "opacity-60" : ""}`}
        aria-label="Role"
      >
        {roleOptions.map((option) => (
          <option key={option} value={option}>
            {option[0].toUpperCase() + option.slice(1)}
          </option>
        ))}
      </select>
      {promoting ? (
        <input
          name="confirm_role"
          required
          placeholder="Type PROMOTE ADMIN"
          className={compactField}
          aria-label="Confirm administrator promotion"
        />
      ) : null}
      <button
        type="submit"
        disabled={pending || disabled || selected === role}
        className="rounded-lg border border-[#e5e7eb] px-2.5 py-1 text-[10.5px] font-medium text-[#475569] transition hover:bg-[#f8fafc] disabled:cursor-not-allowed disabled:opacity-45"
      >
        {pending ? "Saving…" : "Save role"}
      </button>
      {state ? (
        <span
          className={`block text-[10px] leading-snug ${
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
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left">
        <thead>
          <tr className="border-b border-[#e5e7eb]">
            <th className="py-2 pr-3 text-[10.5px] font-semibold uppercase tracking-wider text-[#64748b]">
              Person
            </th>
            <th className="py-2 pr-3 text-[10.5px] font-semibold uppercase tracking-wider text-[#64748b]">
              University
            </th>
            <th className="py-3 pr-3 text-[10.5px] font-semibold uppercase tracking-wider text-[#64748b]">
              ID
            </th>
            <th className="py-2 pr-3 text-[10.5px] font-semibold uppercase tracking-wider text-[#64748b]">
              Role
            </th>
            <th className="py-2 pr-3 text-[10.5px] font-semibold uppercase tracking-wider text-[#64748b]">
              Status
            </th>
            <th className="py-2 text-right text-[10.5px] font-semibold uppercase tracking-wider text-[#64748b]">
              Actions
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const self = row.id === selfId;
            return (
              <tr
                key={row.id}
                className="border-b border-[#f1f5f9] align-top last:border-0"
              >
                <td className="py-2.5 pr-3">
                  <Link
                    href={`/admin/people/${row.id}`}
                    className="text-[12.5px] font-medium text-[#1e293b] hover:text-[#1d4ed8] hover:underline"
                  >
                    {row.full_name ?? "Unnamed"}
                  </Link>
                  {self ? (
                    <span className="ml-1.5 text-[10px] font-normal text-[#64748b]">
                      (you)
                    </span>
                  ) : null}
                  <p className="text-[10.5px] text-[#64748b]">{row.email}</p>
                  {row.department ? (
                    <p className="truncate text-[10px] text-[#64748b]">
                      {row.department}
                    </p>
                  ) : null}
                </td>
                <td className="max-w-[180px] py-2.5 pr-3 text-[11px] leading-snug text-[#475569]">
                  {row.university ?? "—"}
                </td>
                <td className="tabular py-2.5 pr-3 text-[11px] text-[#64748b]">
                  {row.student_no ?? row.staff_no ?? "—"}
                  <span className="block text-[9.5px] text-[#94a3b8]">
                    {row.student_no ? "student" : row.staff_no ? "staff" : ""}
                  </span>
                </td>
                <td className="py-2.5 pr-3">
                  <PersonRoleForm
                    personId={row.id}
                    role={row.role}
                    disabled={self}
                  />
                </td>
                <td className="py-2.5 pr-3">
                  {row.is_active ? (
                    <Badge tone="good">Active</Badge>
                  ) : (
                    <Badge tone="warn">Disabled</Badge>
                  )}
                </td>
                <td className="py-2.5 text-right">
                  <div className="flex flex-col items-end gap-1.5">
                    <Link
                      href={`/admin/people/${row.id}`}
                      className="text-[11px] font-medium text-[#1d4ed8] hover:underline"
                    >
                      Account 360
                    </Link>
                    {!self ? (
                      <ActionButton
                        action={togglePersonActive}
                        label={row.is_active ? "Disable" : "Enable"}
                        tone={row.is_active ? "danger" : "quiet"}
                        hidden={{
                          id: row.id,
                          is_active: row.is_active ? "false" : "true",
                        }}
                        confirm={
                          row.is_active
                            ? `Disable ${row.full_name ?? row.email}? They will not be able to sign in.`
                            : undefined
                        }
                      />
                    ) : null}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
