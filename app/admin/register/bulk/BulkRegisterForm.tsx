"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { field, label, quietButton } from "@/components/ui";
import { bulkRegisterPeople, type BulkRegisterState } from "./actions";

const SAMPLE = `full_name,email,role,id_number,password,department,class_code
Example Student,example.student@zzu.edu.cn,student,202480090999,Example#Pass123,Software Engineering,SE-2024-01
Example Teacher,example.teacher@zzu.edu.cn,faculty,ZZU-STAFF-999,Example#Pass123,Software Engineering,`;

export function BulkRegisterForm() {
  const router = useRouter();
  const [csv, setCsv] = useState("");
  const [state, setState] = useState<BulkRegisterState | null>(null);
  const [busy, setBusy] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);

  async function chooseFile(file: File | null) {
    setFileError(null);
    if (!file) return;
    if (file.size > 200_000) {
      setFileError("That file is larger than 200 KB. Split the batch or paste a smaller CSV.");
      return;
    }
    const text = await file.text();
    setCsv(text);
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setState(null);
    try {
      const data = new FormData();
      data.set("csv", csv);
      const result = await bulkRegisterPeople(data);
      setState(result);
      if (result.ok) router.refresh();
    } catch (error) {
      setState({
        ok: false,
        message:
          error instanceof Error ? error.message : "Could not run the batch.",
        results: [],
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <div className="flex flex-wrap items-end gap-3">
        <div>
          <label className={label} htmlFor="bulk-file">
            Choose CSV file (optional)
          </label>
          <input
            id="bulk-file"
            type="file"
            accept=".csv,text/csv,text/plain"
            onChange={(event) => void chooseFile(event.target.files?.[0] ?? null)}
            className="mt-1 block text-[12px] text-[#475569] file:mr-3 file:rounded-lg file:border-0 file:bg-[#eff6ff] file:px-3 file:py-1.5 file:text-[11.5px] file:font-medium file:text-[#1d4ed8]"
          />
        </div>
        <button
          type="button"
          className={quietButton}
          onClick={() => {
            setCsv(SAMPLE);
            setState(null);
          }}
        >
          Fill sample CSV
        </button>
      </div>
      {fileError ? (
        <p className="text-[11.5px] text-red-700">{fileError}</p>
      ) : null}

      <div>
        <label className={label} htmlFor="bulk-csv">
          CSV content
        </label>
        <textarea
          id="bulk-csv"
          value={csv}
          onChange={(event) => setCsv(event.target.value)}
          rows={8}
          spellCheck={false}
          placeholder={SAMPLE}
          className={`${field} font-mono text-[11px] leading-relaxed`}
        />
        <p className="mt-1.5 text-[10.5px] leading-relaxed text-[#64748b]">
          Required columns: <code>full_name, email, role, id_number, password</code>.
          Optional: <code>department, class_code</code>. Up to 100 rows. Use
          your own university email domain. Leave <code>class_code</code> empty
          for faculty. No phone column is accepted.
        </p>
      </div>

      <button
        type="submit"
        disabled={busy || !csv.trim()}
        className="rounded-xl bg-[#1d4ed8] px-4 py-2.5 text-[12.5px] font-medium text-white transition hover:bg-[#1e40af] disabled:cursor-not-allowed disabled:opacity-45"
      >
        {busy ? "Registering batch…" : "Register from CSV"}
      </button>

      {state ? (
        <div className="space-y-3">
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
          {state.results.length > 0 ? (
            <div className="overflow-x-auto rounded-xl border border-[#e5e7eb]">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-[#e5e7eb] bg-[#f8fafc]">
                    {["Row", "Name", "Email", "Result"].map((heading) => (
                      <th
                        key={heading}
                        className="px-3 py-2 text-[10.5px] font-semibold uppercase tracking-wider text-[#64748b]"
                      >
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {state.results.map((row) => (
                    <tr
                      key={row.row}
                      className="border-b border-[#f1f5f9] align-top last:border-0"
                    >
                      <td className="tabular px-3 py-2 text-[11px] text-[#64748b]">
                        {row.row}
                      </td>
                      <td className="px-3 py-2 text-[11.5px] text-[#1e293b]">
                        {row.name}
                      </td>
                      <td className="px-3 py-2 text-[11px] text-[#475569]">
                        {row.email}
                      </td>
                      <td
                        className={`px-3 py-2 text-[11px] leading-snug ${
                          row.ok ? "text-emerald-700" : "text-red-700"
                        }`}
                      >
                        {row.message}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
        </div>
      ) : null}
    </form>
  );
}
