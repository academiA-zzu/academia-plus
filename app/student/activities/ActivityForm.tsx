"use client";

import { useActionState, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { field, label, primaryButton } from "@/components/ui";
import { imageFingerprint } from "@/lib/image-fingerprint";
import { compressImage } from "@/lib/image-compress";
import { addActivity, type ActivityState } from "./actions";

export function ActivityForm() {
  const router = useRouter();
  const fileInput = useRef<HTMLInputElement>(null);
  const [state, formAction, pending] = useActionState<
    ActivityState | null,
    FormData
  >(async (_previous, formData) => {
    const result = await addActivity(formData);
    if (result.ok) {
      setFileName(null);
      setPhash("");
      router.refresh();
    }
    return result;
  }, null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [phash, setPhash] = useState("");
  const [clientError, setClientError] = useState<string | null>(null);

  return (
    <form action={formAction} className="space-y-3">
      <label className={label} htmlFor="activity-title">
        Title
      </label>
      <input
        id="activity-title"
        name="title"
        required
        minLength={3}
        maxLength={140}
        placeholder="National software design competition"
        className={field}
      />

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className={label} htmlFor="activity-category">
            Category
          </label>
          <select
            id="activity-category"
            name="category"
            className={field}
            defaultValue="co_curricular"
          >
            <option value="co_curricular">Co-curricular</option>
            <option value="academic">Academic</option>
          </select>
        </div>
        <div>
          <label className={label} htmlFor="activity-date">
            Date
          </label>
          <input
            id="activity-date"
            name="date"
            type="date"
            className={field}
          />
        </div>
      </div>

      <label className={label} htmlFor="activity-role">
        Your role (optional)
      </label>
      <input
        id="activity-role"
        name="role"
        maxLength={120}
        placeholder="Team leader, volunteer, presenter"
        className={field}
      />

      <label className={label} htmlFor="activity-description">
        What did you do?
      </label>
      <textarea
        id="activity-description"
        name="description"
        rows={3}
        maxLength={1200}
        placeholder="Two or three sentences a teacher can verify."
        className={`${field} resize-y`}
      />

      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#64748b]">
          Evidence (PDF, JPG or PNG, max 10 MB)
        </p>
        <input type="hidden" name="phash" value={phash} />
        <label className="mt-1 flex cursor-pointer items-center gap-3 rounded-lg border border-dashed border-[#d9d3c5] bg-[#f8fafc] px-3 py-3 transition hover:border-[#1d4ed8] hover:bg-[#f1f5f9]">
          <span className="min-w-0">
            <span className="block truncate text-[12px] font-medium text-[#334155]">
              {fileName ?? "Choose a certificate or photograph"}
            </span>
            <span className="block text-[10.5px] text-[#64748b]">
              A certificate, letter or event photograph
            </span>
          </span>
          <input
            ref={fileInput}
            type="file"
            name="evidence"
            accept="application/pdf,image/jpeg,image/png,.pdf,.jpg,.jpeg,.png"
            className="sr-only"
            onChange={async (event) => {
              const file = event.target.files?.[0];
              setFileName(file?.name ?? null);
              setPhash("");
              setClientError(null);
              if (!file) return;
              if (file.size > 10 * 1024 * 1024) {
                setClientError("That file is larger than 10 MB.");
                return;
              }
              const allowed =
                /^(application\/pdf|image\/jpeg|image\/png)$/i.test(file.type) ||
                /\.(pdf|jpe?g|png)$/i.test(file.name);
              if (!allowed) {
                setClientError("Only PDF, JPEG and PNG files are accepted.");
                return;
              }

              const upload = await compressImage(file);
              if (upload !== file && fileInput.current) {
                const transfer = new DataTransfer();
                transfer.items.add(upload);
                fileInput.current.files = transfer.files;
              }
              setFileName(
                upload === file
                  ? file.name
                  : `${upload.name} · ${Math.max(1, Math.round(upload.size / 1024))} KB after compression`,
              );

              const fingerprint = await imageFingerprint(upload);
              if (fingerprint) setPhash(fingerprint);
            }}
          />
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={pending} className={primaryButton}>
          {pending ? "Saving…" : "Add activity"}
        </button>
        {state ? (
          <p
            role="status"
            className={`text-[11.5px] leading-snug ${
              state.ok ? "text-emerald-700" : "text-red-700"
            }`}
          >
            {state.message}
          </p>
        ) : null}
        {clientError ? (
          <p className="text-[11.5px] text-red-700">{clientError}</p>
        ) : null}
      </div>
    </form>
  );
}
