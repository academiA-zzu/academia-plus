import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { StaffShell } from "@/components/StaffShell";
import {
  Badge,
  Card,
  EmptyState,
  field,
  label as labelClass,
  primaryButton,
} from "@/components/ui";
import { facultyGroups, facultyLinks } from "@/lib/staff-nav";
import { facultyTeachesStudent } from "@/lib/identity-access";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  documentDate,
  kindLabel,
  type DocumentExtract,
  type DocumentKind,
} from "@/lib/student-records";
import { saveStudentIdentity, saveStudentPhone } from "../actions";

type FieldDef = {
  name: string;
  label: string;
  type?: "text" | "date" | "textarea";
  wide?: boolean;
};

const FORMS: Record<DocumentKind, FieldDef[]> = {
  passport: [
    { name: "number", label: "Passport number" },
    { name: "country", label: "Country" },
    { name: "nationality", label: "Nationality" },
    { name: "sex", label: "Sex" },
    { name: "date_of_birth", label: "Date of birth", type: "date" },
    { name: "place_of_birth", label: "Place of birth" },
    { name: "issued_on", label: "Issued on", type: "date" },
    { name: "expires_on", label: "Expires on", type: "date" },
    { name: "issued_at", label: "Issued at" },
    { name: "authority", label: "Authority" },
    { name: "id_card_no", label: "National ID card" },
    { name: "address", label: "Address" },
    { name: "notes", label: "Notes", type: "textarea", wide: true },
  ],
  visa: [
    { name: "number", label: "Visa number" },
    { name: "category", label: "Category" },
    { name: "entries", label: "Entries" },
    { name: "country", label: "Country" },
    { name: "issued_on", label: "Issued on", type: "date" },
    { name: "issued_at", label: "Issued at" },
    { name: "enter_before", label: "Enter before (entry deadline)", type: "date" },
    { name: "duration_of_each_stay", label: "Duration of each stay" },
    { name: "passport_no", label: "Passport number" },
    { name: "notes", label: "Notes", type: "textarea", wide: true },
  ],
  residence_permit: [
    { name: "number", label: "Permit number" },
    { name: "category", label: "Category" },
    { name: "issued_on", label: "Issued on", type: "date" },
    { name: "expires_on", label: "Expires on", type: "date" },
    { name: "issued_at", label: "Issued at" },
    { name: "authority", label: "Authority" },
    { name: "notes", label: "Notes", type: "textarea", wide: true },
  ],
  other: [
    { name: "number", label: "Number" },
    { name: "issued_on", label: "Issued on", type: "date" },
    { name: "expires_on", label: "Expires on", type: "date" },
    { name: "authority", label: "Authority" },
    { name: "notes", label: "Notes", type: "textarea", wide: true },
  ],
};

type DocRow = {
  id: string;
  file_path: string | null;
  file_name: string | null;
  uploaded_at: string | null;
  ai_extract: DocumentExtract | null;
};

const KIND_ORDER: DocumentKind[] = [
  "passport",
  "visa",
  "residence_permit",
  "other",
];

export default async function FacultyStudentIdentityPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string; error?: string }>;
}) {
  const { supabase, user, profile } = await requireRole("faculty");
  const { id } = await params;
  const query = await searchParams;

  const allowed = await facultyTeachesStudent(supabase, user.id, id);
  if (!allowed) notFound();

  const admin = createAdminClient();
  if (!admin) {
    return (
      <StaffShell
        profile={profile}
        area="Faculty workspace"
        links={facultyLinks}
        groups={facultyGroups}
        title="Profile & visa"
        subtitle="Identity details are updated by the faculty who teach the student."
        current="/faculty/progress"
        badge="Faculty"
      >
        <EmptyState title="Server not configured">
          Add SUPABASE_SERVICE_ROLE_KEY on the server to view and update
          identity documents.
        </EmptyState>
      </StaffShell>
    );
  }

  const [{ data: student }, { data: docRows }, { data: myClasses }] =
    await Promise.all([
      admin
        .from("profiles")
        .select("id, full_name, student_no, email, phone, department, university")
        .eq("id", id)
        .maybeSingle(),
      admin
        .from("documents")
        .select("id, file_path, file_name, uploaded_at, ai_extract")
        .eq("owner_id", id)
        .is("leave_request_id", null)
        .order("uploaded_at", { ascending: false }),
      supabase.from("classes").select("id, code, name").eq("faculty_id", user.id),
    ]);

  if (!student) notFound();

  const classIds = (myClasses ?? []).map((row) => row.id as string);
  const { data: memberships } = classIds.length
    ? await supabase
        .from("class_members")
        .select("class_id")
        .in("class_id", classIds)
        .eq("student_id", id)
    : { data: [] as { class_id: string }[] };
  const mine = new Set((memberships ?? []).map((row) => row.class_id as string));
  const sharedClasses = (myClasses ?? []).filter((row) =>
    mine.has(row.id as string),
  );

  const docs = (docRows ?? []) as DocRow[];
  const byKind = new Map<DocumentKind, DocRow>();
  for (const doc of docs) {
    const kind = doc.ai_extract?.type;
    if (kind && !byKind.has(kind)) byKind.set(kind, doc);
  }

  const savedMessage =
    query.saved === "contact"
      ? "Phone number saved."
      : query.saved
        ? `${kindLabel(query.saved as DocumentKind)} details saved.`
        : null;

  return (
    <StaffShell
      profile={profile}
      area="Faculty workspace"
      links={facultyLinks}
      groups={facultyGroups}
      title="Profile & visa"
      subtitle="Students view these details read-only. Faculty of their class update and verify them; administrators have no access."
      current="/faculty/progress"
      badge="Faculty"
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[16px] font-semibold text-[#0f172a]">
            {student.full_name ?? "Student"}
          </p>
          <p className="text-[12px] text-[#64748b]">
            {student.student_no ?? "No student ID"} · {student.email}
            {sharedClasses.length > 0
              ? ` · ${sharedClasses.map((klass) => klass.code).join(", ")}`
              : ""}
          </p>
        </div>
        <Link
          href="/faculty/progress"
          className="text-[12px] font-medium text-[#1d4ed8] hover:underline"
        >
          ← Back to Study progress
        </Link>
      </div>

      {query.error ? (
        <p
          role="alert"
          className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-[12px] text-red-700"
        >
          {query.error}
        </p>
      ) : savedMessage ? (
        <p
          role="status"
          className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-[12px] text-emerald-700"
        >
          {savedMessage}
        </p>
      ) : null}

      <div className="grid items-start gap-5 xl:grid-cols-[320px_minmax(0,1fr)]">
        <Card title="Contact" className="scroll-mt-24" >
          <div id="contact" />
          <form action={saveStudentPhone} className="space-y-3">
            <input type="hidden" name="studentId" value={id} />
            <div>
              <label className={labelClass} htmlFor="student-phone">
                Phone
              </label>
              <input
                id="student-phone"
                name="phone"
                type="tel"
                defaultValue={(student.phone as string | null) ?? ""}
                className={field}
                placeholder="Student phone number"
              />
            </div>
            <button type="submit" className={primaryButton}>
              Save phone
            </button>
            <p className="text-[11px] leading-relaxed text-[#64748b]">
              Name, student ID and email stay with the university record. A
              student can change only their profile photo; phone, passport,
              visa and residence-permit details are updated here by faculty.
            </p>
          </form>

          <dl className="mt-4 space-y-1.5 border-t border-[#f1f5f9] pt-3 text-[11.5px]">
            <div className="flex justify-between gap-3">
              <dt className="text-[#64748b]">University</dt>
              <dd className="text-right font-medium text-[#1e293b]">
                {(student.university as string | null) ?? "—"}
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-[#64748b]">Department</dt>
              <dd className="text-right font-medium text-[#1e293b]">
                {(student.department as string | null) ?? "—"}
              </dd>
            </div>
          </dl>
        </Card>

        <div className="space-y-5">
          {KIND_ORDER.map((kind) => {
            const doc = byKind.get(kind);
            const extract = (doc?.ai_extract ?? { type: kind }) as DocumentExtract;
            const verified = Boolean(extract.verified_at);
            return (
              <Card
                key={kind}
                title={kind === "other" ? "Other document" : kindLabel(kind)}
                action={
                  <div className="flex items-center gap-2">
                    {doc?.file_path ? (
                      <Link
                        href={`/faculty/students/${id}/scan?doc=${doc.id}`}
                        target="_blank"
                        className="text-[11.5px] font-medium text-[#1d4ed8] hover:underline"
                      >
                        Open scan
                      </Link>
                    ) : (
                      <span className="text-[10.5px] text-[#64748b]">
                        No scan on file
                      </span>
                    )}
                    <Badge tone={verified ? "good" : doc ? "warn" : "neutral"}>
                      {verified
                        ? "Verified"
                        : doc
                          ? "Not verified"
                          : "Not on file"}
                    </Badge>
                  </div>
                }
              >
                <div id={kind} />
                {verified && extract.verified_at ? (
                  <p className="mb-3 text-[10.5px] text-[#64748b]">
                    Last verified {documentDate(extract.verified_at.slice(0, 10)) ?? extract.verified_at}
                  </p>
                ) : null}
                <form action={saveStudentIdentity} className="space-y-3">
                  <input type="hidden" name="studentId" value={id} />
                  <input type="hidden" name="kind" value={kind} />
                  <div className="grid gap-3 sm:grid-cols-2">
                    {FORMS[kind].map((def) => {
                      const value = String(
                        (extract as unknown as Record<string, unknown>)[
                          def.name
                        ] ?? "",
                      );
                      const inputId = `${kind}-${def.name}`;
                      return (
                        <div
                          key={def.name}
                          className={def.wide ? "sm:col-span-2" : ""}
                        >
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
                      <label
                        className={labelClass}
                        htmlFor={`${kind}-scan`}
                      >
                        {doc?.file_path
                          ? "Replace scan (optional)"
                          : "Attach scan (optional)"}
                      </label>
                      <input
                        id={`${kind}-scan`}
                        name="scan"
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png"
                        className="mt-1 block w-full text-[11.5px] text-[#475569] file:mr-2 file:rounded-lg file:border file:border-[#e5e7eb] file:bg-white file:px-3 file:py-1.5 file:text-[11.5px] file:font-medium file:text-[#1d4ed8] hover:file:bg-[#eff6ff]"
                      />
                      <p className="mt-1 text-[10.5px] text-[#64748b]">
                        PDF, JPG or PNG, up to 10 MB. Stored privately, opened
                        by students and their class faculty only.
                      </p>
                    </div>
                    <button type="submit" className={primaryButton}>
                      Save {kind === "other" ? "document" : kindLabel(kind).toLowerCase()}
                    </button>
                  </div>
                </form>
              </Card>
            );
          })}
        </div>
      </div>
    </StaffShell>
  );
}
