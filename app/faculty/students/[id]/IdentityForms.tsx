"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { field, label as labelClass, primaryButton } from "@/components/ui";

type Result = { ok: boolean; message: string };
type ServerAction = (formData: FormData) => Promise<Result>;

export type FieldDef = {
  name: string;
  label: string;
  type?: "text" | "date" | "textarea";
  wide?: boolean;
};

/** Phone number of the student, editable by the faculty of their class. */
export function PhoneForm({
  studentId,
  initialPhone,
  action,
}: {
  studentId: string;
  initialPhone: string;
  action: ServerAction;
}) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState<Result | null, FormData>(
    async (_previous, formData) => action(formData),
    null,
  );

  useEffect(() => {
    if (state?.ok) router.refresh();
  }, [state, router]);

  return (
    <form action={formAction} className="space-y-3">
      <input type="hidden" name="studentId" value={studentId} />
      <div>
        <label className={labelClass} htmlFor="student-phone">
          Phone
        </label>
        <input
          id="student-phone"
          name="phone"
          type="tel"
          defaultValue={initialPhone}
          className={field}
          placeholder="Student phone number"
        />
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={pending} className={primaryButton}>
          {pending ? "Saving…" : "Save phone"}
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
      </div>
    </form>
  );
}

/** One identity document: passport, visa, residence permit or other. */
export function IdentityForm({
  studentId,
  kind,
  title,
  fields,
  values,
  hasScan,
  action,
}: {
  studentId: string;
  kind: string;
  title: string;
  fields: FieldDef[];
  values: Record<string, string>;
  hasScan: boolean;
  action: ServerAction;
}) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState<Result | null, FormData>(
    async (_previous, formData) => action(formData),
    null,
  );

  useEffect(() => {
    if (state?.ok) router.refresh();
  }, [state, router]);

  const slug = kind.toLowerCase();

  return (
    <form action={formAction} className="space-y-3">
      <input type="hidden" name="studentId" value={studentId} />
      <input type="hidden" name="kind" value={kind} />
      <div className="grid gap-3 sm:grid-cols-2">
        {fields.map((def) => {
          const value = values[def.name] ?? "";
          const inputId = `${slug}-${def.name}`;
          return (
            <div key={def.name} className={def.wide ? "sm:col-span-2" : ""}>
              <label className={labelClass} htmlFor={inputId}>
                {def.label}
              </label>
              {def.type === "textarea" ? (
                <textarea
                  id={inputId}
                  name={def.name}
                  defaultValue={value}
                  rows={3}
                  className={field}
                />
              ) : (
                <input
                  id={inputId}
                  name={def.name}
                  type={def.type ?? "text"}
                  defaultValue={value}
                  className={field}
                />
              )}
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap items-end justify-between gap-3 border-t border-[#f1f5f9] pt-3">
        <div className="min-w-[220px] flex-1">
          <label className={labelClass} htmlFor={`${slug}-scan`}>
            {hasScan ? "Replace scan (optional)" : "Attach scan (optional)"}
          </label>
          <input
            id={`${slug}-scan`}
            name="scan"
            type="file"
            accept=".pdf,.jpg,.jpeg,.png"
            className="mt-1 block w-full text-[11.5px] text-[#475569] file:mr-2 file:rounded-lg file:border file:border-[#e5e7eb] file:bg-white file:px-3 file:py-1.5 file:text-[11.5px] file:font-medium file:text-[#1d4ed8] hover:file:bg-[#eff6ff]"
          />
          <p className="mt-1 text-[10.5px] text-[#64748b]">
            PDF, JPG or PNG, up to 10 MB. Stored privately, opened by students
            and their class faculty only.
          </p>
        </div>
        <button type="submit" disabled={pending} className={primaryButton}>
          {pending ? "Saving…" : `Save ${title.toLowerCase()}`}
        </button>
      </div>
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
    </form>
  );
}
