"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { registerPerson } from "./actions";

type ClassOption = { id: string; code: string; name: string };

const field =
  "mt-1 w-full rounded-lg border border-[#e2e8f0] bg-white px-3 py-2 text-[12.5px] text-[#1e293b] outline-none transition focus:border-[#1d4ed8] focus:ring-4 focus:ring-[#1d4ed8]/10";
const label =
  "block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#64748b]";

export function RegisterForm({ classes }: { classes: ClassOption[] }) {
  const router = useRouter();
  const [role, setRole] = useState<"student" | "faculty">("student");
  const [state, setState] = useState<{ ok: boolean; message: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // React clears currentTarget after the handler yields; capture the form
    // before the await so it can still be reset on success.
    const form = event.currentTarget;
    setBusy(true);
    setState(null);
    try {
      const result = await registerPerson(new FormData(form));
      setState(result);
      if (result.ok) {
        form.reset();
        router.refresh();
      }
    } catch (error) {
      setState({
        ok: false,
        message: error instanceof Error ? error.message : "Could not register the account.",
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} method="post" className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className={label} htmlFor="register-role">
            Account type
          </label>
          <select
            id="register-role"
            name="role"
            value={role}
            onChange={(event) => setRole(event.target.value as "student" | "faculty")}
            className={field}
          >
            <option value="student">Student</option>
            <option value="faculty">Faculty</option>
          </select>
        </div>
        <div>
          <label className={label} htmlFor="register-id">
            {role === "student" ? "Roll number / student ID" : "Staff number"}
          </label>
          <input
            id="register-id"
            name="id_number"
            required
            placeholder={role === "student" ? "202480090130" : "ZZU-STAFF-104"}
            className={field}
          />
        </div>
      </div>

      <div>
        <label className={label} htmlFor="register-name">
          Full name (as on the university record)
        </label>
        <input
          id="register-name"
          name="full_name"
          required
          minLength={3}
          placeholder="e.g. Akibul Islam Imon"
          className={field}
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className={label} htmlFor="register-email">
            University email
          </label>
          <input
            id="register-email"
            name="email"
            type="email"
            required
            placeholder="student@zzu.edu.cn"
            className={field}
          />
        </div>
        <div>
          <label className={label} htmlFor="register-phone">
            Phone (optional)
          </label>
          <input id="register-phone" name="phone" placeholder="166…" className={field} />
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className={label} htmlFor="register-department">
            Department (optional)
          </label>
          <input
            id="register-department"
            name="department"
            placeholder="Software Engineering"
            className={field}
          />
        </div>
        <div>
          <label className={label} htmlFor="register-password">
            Temporary password
          </label>
          <input
            id="register-password"
            name="password"
            type="text"
            required
            minLength={8}
            autoComplete="off"
            placeholder="At least 8 characters"
            className={field}
          />
        </div>
      </div>

      {role === "student" ? (
        <div>
          <label className={label} htmlFor="register-class">
            Enrol in a class (optional)
          </label>
          <select id="register-class" name="class_id" className={field} defaultValue="">
            <option value="">No class yet</option>
            {classes.map((klass) => (
              <option key={klass.id} value={klass.id}>
                {klass.code} — {klass.name}
              </option>
            ))}
          </select>
        </div>
      ) : null}

      <button
        type="submit"
        disabled={busy}
        className="rounded-xl bg-[#1d4ed8] px-4 py-2.5 text-[12.5px] font-medium text-white transition hover:bg-[#1e40af] disabled:opacity-45"
      >
        {busy ? "Registering…" : `Register ${role}`}
      </button>

      {state ? (
        <p
          role="status"
          className={`rounded-lg px-3 py-2 text-[12px] leading-relaxed ${
            state.ok
              ? "border border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border border-red-200 bg-red-50 text-red-700"
          }`}
        >
          {state.message}
        </p>
      ) : null}
    </form>
  );
}
