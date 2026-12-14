import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { AvatarUpload } from "./AvatarUpload";
import {
  Badge,
  Card,
  EmptyState,
  StudentShell,
} from "@/components/StudentShell";
import {
  daysUntil,
  documentDate,
  getContact,
  getStudentDocuments,
  kindLabel,
  programmeLabel,
  type StudentDocument,
} from "@/lib/student-records";
import { ZZU_UNIVERSITY, zzuCoursePlan } from "@/lib/zzu-data";
import { ScanUpload } from "./ScanUpload";

function Field({
  label,
  value,
  hint,
}: {
  label: string;
  value?: string | null;
  hint?: string | null;
}) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-[#f1f4f7] py-1.5 last:border-0">
      <span className="shrink-0 text-[11px] text-[#64748b]">{label}</span>
      <span className="text-right text-[12px] font-medium text-[#1e293b]">
        {value ?? (
          <span className="font-normal text-[#64748b]">Not on file</span>
        )}
        {hint ? (
          <span className="block text-[10.5px] font-normal text-[#64748b]">
            {hint}
          </span>
        ) : null}
      </span>
    </div>
  );
}

function ExpiryBadge({ date }: { date?: string }) {
  const days = daysUntil(date);
  if (days === null) return null;
  const tone = days < 0 ? "bad" : days <= 180 ? "warn" : "good";
  const label =
    days < 0
      ? `Expired ${Math.abs(days)} days ago`
      : days === 0
        ? "Expires today"
        : `${days} days left`;
  return <Badge tone={tone}>{label}</Badge>;
}

function DocumentCard({ document }: { document: StudentDocument }) {
  const d = document.extract;
  const isPassport = d.type === "passport";
  // A visa's "enter before" is an entry deadline, not an expiry: calling it
  // expired would tell the student their right to stay has ended, which the
  // document does not say.
  const entryDays = daysUntil(d.enter_before);
  const badge = d.expires_on ? (
    <ExpiryBadge date={d.expires_on} />
  ) : entryDays !== null ? (
    <Badge tone={entryDays < 0 ? "warn" : "info"}>
      {entryDays < 0
        ? "Entry deadline passed"
        : `Enter by ${documentDate(d.enter_before)}`}
    </Badge>
  ) : null;

  return (
    <Card title={kindLabel(d.type)} action={badge}>
      <div>
        <Field
          label={isPassport ? "Passport number" : "Visa number"}
          value={d.number}
        />
        {d.category ? <Field label="Category" value={d.category} /> : null}
        {d.entries ? <Field label="Entries" value={d.entries} /> : null}
        {d.country ? <Field label="Country" value={d.country} /> : null}
        {d.nationality ? (
          <Field label="Nationality" value={d.nationality} />
        ) : null}
        {d.sex ? <Field label="Sex" value={d.sex} /> : null}
        {d.date_of_birth ? (
          <Field label="Date of birth" value={documentDate(d.date_of_birth)} />
        ) : null}
        {d.place_of_birth ? (
          <Field label="Place of birth" value={d.place_of_birth} />
        ) : null}
        {d.id_card_no ? (
          <Field label="National ID card" value={d.id_card_no} />
        ) : null}
        {d.issued_on ? (
          <Field label="Issued on" value={documentDate(d.issued_on)} />
        ) : null}
        {d.expires_on ? (
          <Field
            label="Expires on"
            value={documentDate(d.expires_on)}
            hint={`${daysUntil(d.expires_on)} days from today`}
          />
        ) : null}
        {d.enter_before ? (
          <Field
            label="Enter before"
            value={documentDate(d.enter_before)}
            hint="Entry deadline, not the length of stay"
          />
        ) : null}
        {d.issued_at ? <Field label="Issued at" value={d.issued_at} /> : null}
        {d.authority ? <Field label="Authority" value={d.authority} /> : null}
        {d.duration_of_each_stay ? (
          <Field
            label="Duration of each stay"
            value={d.duration_of_each_stay}
          />
        ) : null}
        {d.passport_no ? (
          <Field label="Passport" value={d.passport_no} />
        ) : null}
        {d.address ? <Field label="Address" value={d.address} /> : null}
      </div>

      {d.notes ? (
        <p className="mt-3 rounded-lg border border-[#fde68a] bg-[#fffbeb] px-3 py-2 text-[11.5px] leading-relaxed text-[#92400e]">
          {d.notes}
        </p>
      ) : null}

      <div className="mt-3 flex items-center justify-between gap-3 text-[11px]">
        <span className="text-[#64748b]">
          {document.file_path ? "Scan attached" : "Details only — no scan yet"}
        </span>
        {document.file_path ? (
          <Link
            href={`/student/documents/${document.id}`}
            className="font-medium text-[#1d4ed8] underline"
          >
            Open scan
          </Link>
        ) : null}
      </div>

      <ScanUpload kind={d.type} hasScan={Boolean(document.file_path)} />
    </Card>
  );
}

export default async function ProfilePage() {
  const { supabase, user, profile } = await requireRole("student");
  const [contact, documents] = await Promise.all([
    getContact(supabase, user.id),
    getStudentDocuments(supabase, user.id),
  ]);

  const passport = documents.find((d) => d.extract.type === "passport");
  const visa = documents.find((d) => d.extract.type === "visa");
  const permit = documents.find((d) => d.extract.type === "residence_permit");
  const others = documents.filter((d) => d.extract.type === "other");

  // The photo lives in the private bucket, so it is shown through a short-lived
  // signed URL rather than a permanent public link.
  let avatarSignedUrl: string | null = null;
  if (contact.avatar_url?.startsWith("http")) {
    avatarSignedUrl = contact.avatar_url;
  } else if (contact.avatar_url) {
    const { data } = await supabase.storage
      .from("documents")
      .createSignedUrl(contact.avatar_url, 300);
    avatarSignedUrl = data?.signedUrl ?? null;
  }

  const missing: string[] = [];
  if (!contact.phone) missing.push("Phone number");
  if (!passport) missing.push("Passport details");
  // A residence permit is the stay authorisation: once it is on file, a visa
  // adds history, not a requirement. Do not list the visa as missing then.
  if (!visa && !permit) missing.push("Visa or residence permit");
  if (!permit) missing.push("Residence permit");
  for (const doc of documents) {
    if (!doc.file_path) missing.push(`${kindLabel(doc.extract.type)} scan`);
  }

  return (
    <StudentShell
      profile={profile}
      current="/student/profile"
      title="Profile & documents"
      subtitle="Your contact details, passport and visa. Every student in your class sees this same page; only the records differ."
    >
      <div className="mb-4 flex items-center gap-4 rounded-xl border border-[#e5e7eb] bg-white p-5">
        {avatarSignedUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={avatarSignedUrl}
            alt={contact.full_name ?? "Profile photo"}
            className="h-20 w-20 shrink-0 rounded-full border border-[#e5e7eb] object-cover"
          />
        ) : (
          <span className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-[#eff6ff] text-[22px] font-semibold text-[#1d4ed8]">
            {(contact.full_name ?? "S").slice(0, 1)}
          </span>
        )}
        <div className="min-w-0">
          <p className="truncate text-[18px] font-semibold text-[#0f172a]">
            {contact.full_name}
          </p>
          <p className="mt-0.5 text-[12.5px] text-[#475569]">
            {programmeLabel(contact)}
          </p>
          <p className="mt-0.5 text-[11.5px] text-[#64748b]">
            {profile.university === ZZU_UNIVERSITY
              ? `Semester ${zzuCoursePlan.currentSemester} of 8 · Autumn 2026 · `
              : ""}
            {contact.student_no}
          </p>
          <AvatarUpload />
        </div>
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-[1fr_1.35fr]">
        <div className="space-y-4">
          <Card title="Contact">
            <Field label="Full name" value={contact.full_name} />
            <Field label="Student ID" value={contact.student_no} />
            <Field label="Programme" value={programmeLabel(contact)} />
            {profile.university === ZZU_UNIVERSITY ? (
              <Field
                label="Current semester"
                value={`Semester ${zzuCoursePlan.currentSemester} of 8 · Autumn 2026`}
              />
            ) : null}
            <Field label="University" value={contact.university} />
            <Field label="Email" value={contact.email} />
            <Field label="Phone" value={contact.phone} />
            <p className="mt-3 text-[10.5px] leading-relaxed text-[#64748b]">
              Contact details come from your university record. Ask an
              administrator to correct them if anything is wrong.
            </p>
          </Card>

          <Card title="Still to add">
            {missing.length === 0 ? (
              <p className="text-[12px] text-[#15803d]">
                Your record is complete: contact details, documents and scans.
              </p>
            ) : (
              <ul className="space-y-1.5">
                {missing.map((item) => (
                  <li
                    key={item}
                    className="flex items-center gap-2 text-[12px] text-[#475569]"
                  >
                    <span
                      aria-hidden
                      className="h-1.5 w-1.5 rounded-full bg-[#f59e0b]"
                    />
                    {item}
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <div className="space-y-4">
          {passport ? (
            <DocumentCard document={passport} />
          ) : (
            <Card title="Passport">
              <EmptyState title="No passport on file">
                Your passport number, issue and expiry dates appear here once
                they are recorded. You can attach the scan now.
              </EmptyState>
              <ScanUpload kind="passport" hasScan={false} />
            </Card>
          )}

          {visa ? (
            <DocumentCard document={visa} />
          ) : permit ? (
            <Card title="Visa">
              <p className="text-[12px] leading-relaxed text-[#475569]">
                Covered by your residence permit below. The permit is the stay
                authorisation now — the visa only set the original entry
                deadline. Add the visa as well if you want the full history on
                file.
              </p>
              <ScanUpload kind="visa" hasScan={false} />
            </Card>
          ) : (
            <Card title="Visa">
              <EmptyState title="No visa on file">
                Your visa category, number and entry deadline appear here once
                they are recorded.
              </EmptyState>
              <ScanUpload kind="visa" hasScan={false} />
            </Card>
          )}

          {permit ? (
            <DocumentCard document={permit} />
          ) : (
            <Card title="Residence permit">
              <EmptyState title="No residence permit on file">
                An X1 visa requires a residence permit within 30 days of entry.
                Adding the permit is what lets this page track how long you may
                stay — the visa itself has no stay expiry.
              </EmptyState>
              <ScanUpload kind="residence_permit" hasScan={false} />
            </Card>
          )}

          {others.map((doc) => (
            <DocumentCard key={doc.id} document={doc} />
          ))}
        </div>
      </div>
    </StudentShell>
  );
}
