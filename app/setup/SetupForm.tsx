"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { bootstrapAdmin } from "./actions";

type UniversityOption = {
  slug: string;
  name: string;
  domains: string[];
};

const field =
  "mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#0b4a8f] focus:ring-2 focus:ring-[#0b4a8f]/20";

export function SetupForm({ universities }: { universities: UniversityOption[] }) {
  const router = useRouter();
  const [state, setState] = useState<{ ok: boolean; message: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [slug, setSlug] = useState(universities[0]?.slug ?? "");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setState(null);
    try {
      const result = await bootstrapAdmin(new FormData(event.currentTarget));
      setState(result);
      if (result.ok) {
        router.push(`/signin?u=${slug}&role=admin`);
      }
    } catch (error) {
      setState({
        ok: false,
        message: error instanceof Error ? error.message : "Could not create the administrator.",
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} method="post" className="mt-6 space-y-4">
      <div>
        <label className="text-sm font-medium" htmlFor="setup-university">
          University
        </label>
        <select
          id="setup-university"
          name="university"
          required
          value={slug}
          onChange={(event) => setSlug(event.target.value)}
          className={field}
        >
          {universities.map((university) => (
            <option key={university.slug} value={university.slug}>
              {university.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="text-sm font-medium" htmlFor="setup-name">
          Administrator's full name
        </label>
        <input
          id="setup-name"
          name="full_name"
          required
          minLength={3}
          placeholder="Registrar or ICT office head"
          className={field}
        />
      </div>

      <div>
        <label className="text-sm font-medium" htmlFor="setup-staff-no">
          Staff ID (optional)
        </label>
        <input
          id="setup-staff-no"
          name="staff_no"
          placeholder="e.g. ZZU-ADMIN-001"
          className={field}
        />
      </div>

      <div>
        <label className="text-sm font-medium" htmlFor="setup-email">
          Official university email
        </label>
        <input
          id="setup-email"
          name="email"
          type="email"
          required
          placeholder="admin@zzu.edu.cn"
          className={field}
        />
      </div>

      <div>
        <label className="text-sm font-medium" htmlFor="setup-password">
          Password (at least 8 characters)
        </label>
        <input
          id="setup-password"
          name="password"
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
          className={field}
        />
      </div>

      <div>
        <label className="text-sm font-medium" htmlFor="setup-key">
          Institution setup key (only if the team gave you one)
        </label>
        <input
          id="setup-key"
          name="setup_key"
          type="password"
          autoComplete="off"
          placeholder="Leave empty if none was issued"
          className={field}
        />
      </div>

      <button
        type="submit"
        disabled={busy}
        className="w-full rounded-lg bg-[#0b4a8f] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-[#093c74] disabled:opacity-50"
      >
        {busy ? "Creating…" : "Create the first administrator"}
      </button>

      {state ? (
        <p
          role="status"
          className={`rounded-lg px-3 py-2 text-sm ${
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
