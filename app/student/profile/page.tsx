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
  documentNumberLabel,
  getContact,
  getStudentDocuments,
  kindLabel,
  programmeLabel,
  type StudentDocument,
} from "@/lib/student-records";
import { getLocale } from "@/lib/locale";
import { translate } from "@/lib/i18n";
import { ZZU_UNIVERSITY, zzuCoursePlan } from "@/lib/zzu-data";
import { ScanUpload } from "./ScanUpload";

type Translate = (source: string, vars?: Record<string, string | number>) => string;

function Field({
  label,
  value,
  hint,
  t,
}: {
  label: string;
  value?: string | null;
  hint?: string | null;
  t: Translate;
}) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-[#f1f4f7] py-1.5 last:border-0">
      <span className="shrink-0 text-[11px] text-[#64748b]">{label}</span>
      <span className="text-right text-[12px] font-medium text-[#1e293b]">
        {value ?? (
          <span className="font-normal text-[#64748b]">{t("Not on file")}</span>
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

function ExpiryBadge({ date, t }: { date?: string; t: Translate }) {
  const days = daysUntil(date);
  if (days === null) return null;
  const tone = days < 0 ? "bad" : days <= 180 ? "warn" : "good";
  const label =
    days < 0
      ? t("Expired {n} days ago", { n: Math.abs(days) })
      : days === 0
        ? t("Expires today")
        : t("{n} days left", { n: days });
  return <Badge tone={tone}>{label}</Badge>;
}

function DocumentCard({
  document,
  t,
}: {
  document: StudentDocument;
  t: Translate;
}) {
  const d = document.extract;
  // A visa's "enter before" is an entry deadline, not an expiry: calling it
  // expired would tell the student their right to stay has ended, which the
  // document does not say.
  const entryDays = daysUntil(d.enter_before);
  const expiresIn = daysUntil(d.expires_on);
  // The number a passport, a visa and a residence permit carry is called three
  // different things on the document itself; calling a permit number a visa
  // number was one of the findings of the interface review.
  const numberLabel = documentNumberLabel(d.type);
  const badge = d.expires_on ? (
    <ExpiryBadge date={d.expires_on} t={t} />
  ) : entryDays !== null ? (
    <Badge tone={entryDays < 0 ? "warn" : "info"}>
      {entryDays < 0
        ? t("Entry deadline passed")
        : t("Enter by {date}", { date: documentDate(d.enter_before) ?? "" })}
    </Badge>
  ) : null;

  return (
    <Card title={t(kindLabel(d.type))} action={badge}>
      <div>
        <Field label={t(numberLabel)} value={d.number} t={t} />
        {d.category ? (
          <Field label={t("Category")} value={d.category} t={t} />
        ) : null}
        {d.entries ? (
          <Field label={t("Entries")} value={d.entries} t={t} />
        ) : null}
        {d.country ? (
          <Field label={t("Country")} value={d.country} t={t} />
        ) : null}
        {d.nationality ? (
          <Field label={t("Nationality")} value={d.nationality} t={t} />
        ) : null}
        {d.sex ? <Field label={t("Sex")} value={d.sex} t={t} /> : null}
        {d.date_of_birth ? (
          <Field
            label={t("Date of birth")}
            value={documentDate(d.date_of_birth)}
            t={t}
          />
        ) : null}
        {d.place_of_birth ? (
          <Field label={t("Place of birth")} value={d.place_of_birth} t={t} />
        ) : null}
        {d.id_card_no ? (
          <Field label={t("National ID card")} value={d.id_card_no} t={t} />
        ) : null}
        {d.issued_on ? (
          <Field
            label={t("Issued on")}
            value={documentDate(d.issued_on)}
            t={t}
          />
        ) : null}
        {d.expires_on ? (
          <Field
            label={t("Expires on")}
            value={documentDate(d.expires_on)}
            hint={
              expiresIn === null
                ? null
                : t("{n} days from today", { n: expiresIn })
            }
            t={t}
          />
        ) : null}
        {d.enter_before ? (
          <Field
            label={t("Enter before")}
            value={documentDate(d.enter_before)}
            hint={t("Entry deadline, not the length of stay")}
            t={t}
          />
        ) : null}
        {d.issued_at ? (
          <Field label={t("Issued at")} value={d.issued_at} t={t} />
        ) : null}
        {d.authority ? (
          <Field label={t("Authority")} value={d.authority} t={t} />
        ) : null}
        {d.duration_of_each_stay ? (
          <Field
            label={t("Duration of each stay")}
            value={d.duration_of_each_stay}
            t={t}
          />
        ) : null}
        {d.passport_no ? (
          <Field label={t("Passport")} value={d.passport_no} t={t} />
        ) : null}
        {d.address ? <Field label={t("Address")} value={d.address} t={t} /> : null}
      </div>

      {d.notes ? (
        <p className="mt-3 rounded-lg border border-[#fde68a] bg-[#fffbeb] px-3 py-2 text-[11.5px] leading-relaxed text-[#92400e]">
          {d.notes}
        </p>
      ) : null}

      <div className="mt-3 flex items-center justify-between gap-3 text-[11px]">
        <span className="text-[#64748b]">
          {document.file_path
            ? t("Scan attached")
            : t("Details only — no scan yet")}
        </span>
        {document.file_path ? (
          <Link
            href={`/student/documents/${document.id}`}
            className="font-medium text-[#1d4ed8] underline"
          >
            {t("Open scan")}
          </Link>
        ) : null}
      </div>

      <ScanUpload kind={d.type} hasScan={Boolean(document.file_path)} />
    </Card>
  );
}

export default async function ProfilePage() {
  const { supabase, user, profile } = await requireRole("student");
  const locale = await getLocale();
  const t: Translate = (source, vars) => translate(locale, source, vars);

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
  if (!contact.phone) missing.push(t("Phone number"));
  if (!passport) missing.push(t("Passport details"));
  // A residence permit is the stay authorisation: once it is on file, a visa
  // adds history, not a requirement. Do not list the visa as missing then.
  if (!visa && !permit) missing.push(t("Visa or residence permit"));
  if (!permit) missing.push(t("Residence permit"));
  for (const doc of documents) {
    if (!doc.file_path) {
      missing.push(
        t("{document} scan", { document: t(kindLabel(doc.extract.type)) }),
      );
    }
  }

  const semester = t("Semester {n} of 8 · Autumn 2026", {
    n: zzuCoursePlan.currentSemester,
  });

  return (
    <StudentShell
      profile={profile}
      current="/student/profile"
      title={t("Profile & documents")}
      subtitle={t(
        "Your contact details, passport and visa. Every student in your class sees this same page; only the records differ.",
      )}
    >
      <div className="mb-4 flex items-center gap-4 rounded-xl border border-[#e5e7eb] bg-white p-5">
        {avatarSignedUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={avatarSignedUrl}
            alt={contact.full_name ?? t("Profile photo")}
            className="h-20 w-20 shrink-0 rounded-full border border-[#e5e7eb] object-cover"
          />
        ) : (
          <span className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-[#eff6ff] text-[22px] font-semibold text-[#1d4ed8]">
            {(contact.full_name ?? "S").slice(0, 1)}
          </span>
        )}
        <div className="min-w-0">
          {/* A name is wrapped rather than cut: at 390 px a long name used to
              end in an ellipsis with no way to read the rest. */}
          <p
            className="break-words text-[18px] font-semibold text-[#0f172a]"
            title={contact.full_name ?? undefined}
          >
            {contact.full_name}
          </p>
          <p className="mt-0.5 text-[12.5px] text-[#475569]">
            {programmeLabel(contact)}
          </p>
          <p className="mt-0.5 text-[11.5px] text-[#64748b]">
            {profile.university === ZZU_UNIVERSITY ? `${semester} · ` : ""}
            {contact.student_no}
          </p>
          <AvatarUpload />
        </div>
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-[1fr_1.35fr]">
        <div className="space-y-4">
          <Card title={t("Contact")}>
            <Field label={t("Full name")} value={contact.full_name} t={t} />
            <Field label={t("Student ID")} value={contact.student_no} t={t} />
            <Field
              label={t("Programme")}
              value={programmeLabel(contact)}
              t={t}
            />
            {profile.university === ZZU_UNIVERSITY ? (
              <Field label={t("Current semester")} value={semester} t={t} />
            ) : null}
            <Field
              label={t("University")}
              value={contact.university}
              t={t}
            />
            <Field label={t("Email")} value={contact.email} t={t} />
            <Field label={t("Phone")} value={contact.phone} t={t} />
            <p className="mt-3 text-[10.5px] leading-relaxed text-[#64748b]">
              {t(
                "Contact details come from your university record. Ask an administrator to correct them if anything is wrong.",
              )}
            </p>
          </Card>

          <Card title={t("Still to add")}>
            {missing.length === 0 ? (
              <p className="text-[12px] text-[#15803d]">
                {t(
                  "Your record is complete: contact details, documents and scans.",
                )}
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
            <DocumentCard document={passport} t={t} />
          ) : (
            <Card title={t("Passport")}>
              <EmptyState title={t("No passport on file")}>
                {t(
                  "Your passport number, issue and expiry dates appear here once they are recorded. You can attach the scan now.",
                )}
              </EmptyState>
              <ScanUpload kind="passport" hasScan={false} />
            </Card>
          )}

          {visa ? (
            <DocumentCard document={visa} t={t} />
          ) : permit ? (
            <Card title={t("Visa")}>
              <p className="text-[12px] leading-relaxed text-[#475569]">
                {t(
                  "Covered by your residence permit below. The permit is the stay authorisation now — the visa only set the original entry deadline. Add the visa as well if you want the full history on file.",
                )}
              </p>
              <ScanUpload kind="visa" hasScan={false} />
            </Card>
          ) : (
            <Card title={t("Visa")}>
              <EmptyState title={t("No visa on file")}>
                {t(
                  "Your visa category, number and entry deadline appear here once they are recorded.",
                )}
              </EmptyState>
              <ScanUpload kind="visa" hasScan={false} />
            </Card>
          )}

          {permit ? (
            <DocumentCard document={permit} t={t} />
          ) : (
            <Card title={t("Residence permit")}>
              <EmptyState title={t("No residence permit on file")}>
                {t(
                  "An X1 visa requires a residence permit within 30 days of entry. Adding the permit is what lets this page track how long you may stay — the visa itself has no stay expiry.",
                )}
              </EmptyState>
              <ScanUpload kind="residence_permit" hasScan={false} />
            </Card>
          )}

          {others.map((doc) => (
            <DocumentCard key={doc.id} document={doc} t={t} />
          ))}
        </div>
      </div>
    </StudentShell>
  );
}
