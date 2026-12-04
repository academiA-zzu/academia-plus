"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { submitLeave } from "./actions";

export function LeaveForm({
  classes,
}: {
  classes: { id: string; code: string; name: string }[];
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  return (
    <form
      action={async (formData) => {
        setBusy(true);
        setError(null);
        try {
          await submitLeave(formData);
          router.refresh();
        } catch (e) {
          setError(e instanceof Error ? e.message : "Could not submit.");
        } finally {
          setBusy(false);
        }
      }}
      className="space-y-3"
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm font-medium">
          From
          <input
            type="date"
            name="from"
            required
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </label>
        <label className="text-sm font-medium">
          To
          <input
            type="date"
            name="to"
            required
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </label>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm font-medium">
          Type
          <select
            name="type"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          >
            <option value="medical">Medical</option>
            <option value="personal">Personal</option>
            <option value="official">Official</option>
            <option value="other">Other</option>
          </select>
        </label>
        <label className="text-sm font-medium">
          Class (optional)
          <select
            name="class_id"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          >
            <option value="">All classes</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.code} · {c.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      <label className="block text-sm font-medium">
        Reason
        <textarea
          name="reason"
          required
          rows={3}
          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
        />
      </label>

      <label className="block text-sm font-medium">
        Medical or official document (PDF only, max 10 MB)
        <input
          type="file"
          name="document"
          accept="application/pdf,.pdf"
          className="mt-1 block w-full text-xs text-slate-600"
        />
      </label>
      <p className="text-xs text-slate-500">
        Need the blank form?{" "}
        <a
          href="/forms/leave-request.pdf"
          download
          className="font-medium text-[#0b4a8f] underline"
        >
          Download the leave request PDF
        </a>
        , print or fill it, then upload the signed copy here.
      </p>

      <button
        type="submit"
        disabled={busy}
        className="w-full rounded-lg bg-[#0b4a8f] px-4 py-2.5 text-sm font-medium text-white disabled:opacity-50"
      >
        {busy ? "Submitting…" : "Submit leave request"}
      </button>
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
    </form>
  );
}
