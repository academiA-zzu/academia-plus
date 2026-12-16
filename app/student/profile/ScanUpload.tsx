"use client";

import { useRef, useState, useTransition } from "react";
import { useT } from "@/components/LocaleProvider";
import { uploadIdentityScan } from "./actions";

export function ScanUpload({
  kind,
  hasScan,
}: {
  kind: string;
  hasScan: boolean;
}) {
  const t = useT();
  const [message, setMessage] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [pending, start] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);

  // A file input carries no visible label of its own, so the card it sits in has
  // to name it: three unattached uploads on one page are three identical
  // "Choose file" buttons to a screen reader.
  const documentName =
    kind === "passport"
      ? t("Passport")
      : kind === "residence_permit"
        ? t("Residence permit")
        : t("Visa");

  return (
    <form
      ref={formRef}
      className="mt-3 border-t border-[#eef0f3] pt-3"
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        start(async () => {
          const result = await uploadIdentityScan(data);
          const error = result.error;
          setFailed(Boolean(error));
          setMessage(
            error ? error : t("Scan saved to your documents."),
          );
          if (!error) formRef.current?.reset();
        });
      }}
    >
      <input type="hidden" name="kind" value={kind} />
      <label className="mb-2 block text-[11px] text-[#475569]">
        {t("Expiry on the new document (only if it is a renewal)")}
        <input
          type="date"
          name="expires_on"
          className="mt-1 w-full rounded-lg border border-[#e5e7eb] px-2.5 py-1.5 text-[12px] outline-none focus:border-[#1d4ed8]"
        />
      </label>
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="file"
          name="file"
          accept=".pdf,.jpg,.jpeg,.png"
          required
          aria-label={t("Attach a {document} scan", { document: documentName })}
          className="max-w-full flex-1 text-[11px] text-[#475569] file:mr-2 file:rounded-lg file:border file:border-[#e5e7eb] file:bg-white file:px-2.5 file:py-1.5 file:text-[11px] file:font-medium file:text-[#1d4ed8] hover:file:bg-[#eff6ff]"
        />
        <button
          type="submit"
          disabled={pending}
          className="rounded-lg bg-[#1d4ed8] px-3 py-1.5 text-[11px] font-medium text-white transition hover:bg-[#1e40af] disabled:opacity-60"
        >
          {pending
            ? t("Uploading…")
            : hasScan
              ? t("Replace scan")
              : t("Attach scan")}
        </button>
      </div>
      <p className="mt-1.5 text-[10.5px] text-[#64748b]">
        {t(
          "PDF, JPG or PNG, up to 8 MB. Only you and an administrator can open it.",
        )}
      </p>
      {message ? (
        <p
          role={failed ? "alert" : "status"}
          className={`mt-1.5 text-[11px] ${failed ? "text-red-700" : "text-emerald-700"}`}
        >
          {message}
        </p>
      ) : null}
    </form>
  );
}
