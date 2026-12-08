"use client";

import { useState, useTransition } from "react";
import { resetDemoActivity } from "./actions";

export function ResetDemo() {
  const [confirm, setConfirm] = useState("");
  const [report, setReport] = useState<string | null>(null);
  const [pending, start] = useTransition();

  return (
    <div className="rounded-2xl border border-[#fecaca] bg-[#fff7f7] p-5">
      <h2 className="text-[13px] font-semibold text-[#7f1d1d]">
        Reset demo activity
      </h2>
      <p className="mt-1.5 max-w-2xl text-[12px] leading-relaxed text-[#7f1d1d]/80">
        Clears messages, alerts, quiz attempts and leave requests. Accounts,
        classes, sessions, attendance, notices and documents are kept. Type
        RESET to confirm.
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <input
          value={confirm}
          onChange={(event) => setConfirm(event.target.value)}
          placeholder="Type RESET"
          className="w-32 rounded-lg border border-[#fecaca] bg-white px-3 py-2 text-[12px] outline-none"
        />
        <button
          type="button"
          disabled={confirm !== "RESET" || pending}
          onClick={() =>
            start(async () => {
              const results = await resetDemoActivity();
              const failed = results.filter((r) => r.error);
              setReport(
                failed.length
                  ? failed.map((r) => `${r.table}: ${r.error}`).join(" · ")
                  : "Demo activity cleared. Accounts and attendance are untouched.",
              );
              setConfirm("");
            })
          }
          className="rounded-lg bg-[#b91c1c] px-3.5 py-2 text-[12px] font-medium text-white disabled:opacity-50"
        >
          {pending ? "Clearing…" : "Clear demo activity"}
        </button>
      </div>
      {report ? (
        <p className="mt-2 text-[11.5px] text-[#7f1d1d]">{report}</p>
      ) : null}
    </div>
  );
}
