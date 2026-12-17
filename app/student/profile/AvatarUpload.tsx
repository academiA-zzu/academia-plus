"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useT } from "@/components/LocaleProvider";
import { uploadAvatar } from "./actions";

/** The one part of the profile a student edits themselves: their photo. */
export function AvatarUpload() {
  const t = useT();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  return (
    <form
      className="mt-3"
      method="post"
      onSubmit={async (event) => {
        event.preventDefault();
        // React clears currentTarget after the handler yields; keep the form
        // now so reset() and the success state still work after the upload.
        const form = event.currentTarget;
        setBusy(true);
        setMessage(null);
        try {
          const result = await uploadAvatar(new FormData(form));
          if (result.error) {
            setFailed(true);
            setMessage(result.error);
          } else {
            setFailed(false);
            setMessage(t("Photo updated."));
            form.reset();
            router.refresh();
          }
        } catch (error) {
          setFailed(true);
          setMessage(
            error instanceof Error ? error.message : t("Upload failed."),
          );
        } finally {
          setBusy(false);
        }
      }}
    >
      <label
        className="block text-[10px] font-semibold uppercase tracking-[0.12em] text-[#64748b]"
        htmlFor="avatar-file"
      >
        {t("Profile photo (JPG or PNG, max 5 MB)")}
      </label>
      <input
        id="avatar-file"
        name="file"
        type="file"
        accept="image/jpeg,image/png"
        required
        className="mt-1 block w-full text-[11px] text-[#475569] file:mr-3 file:rounded-lg file:border-0 file:bg-[#eff6ff] file:px-3 file:py-1.5 file:text-[11px] file:font-medium file:text-[#1d4ed8]"
      />
      <button
        type="submit"
        disabled={busy}
        className="mt-2 rounded-lg border border-[#dbe3ee] px-3 py-1.5 text-[11px] font-medium text-[#1d4ed8] transition hover:border-[#93c5fd] disabled:opacity-50"
      >
        {busy ? t("Uploading…") : t("Change photo")}
      </button>
      {message ? (
        <p className={`mt-1.5 text-[11px] ${failed ? "text-red-700" : "text-emerald-700"}`}>
          {message}
        </p>
      ) : null}
      <p className="mt-1.5 text-[10.5px] leading-relaxed text-[#64748b]">
        {t(
          "Your name, roll number and email can only be changed by an administrator.",
        )}
      </p>
    </form>
  );
}
