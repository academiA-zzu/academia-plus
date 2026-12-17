import type { SupabaseClient } from "@supabase/supabase-js";
import { ZZU_UNIVERSITY } from "@/lib/zzu-data";

/**
 * Identity documents — passport, visa, residence permit.
 *
 * These live in the existing `documents` table with `leave_request_id` null,
 * so a passport is never confused with leave evidence. The fields read off the
 * document are kept in `ai_extract` (the column the schema reserves for
 * document facts); `ai_status` is "extracted" and `source` says who read them,
 * because nothing here came from an AI model.
 *
 * A row without a file_path has details but no scan yet. Students view these
 * records read-only; the faculty who teach their class update and verify them
 * (app/faculty/students). Administrators have no access to these records.
 */
export type DocumentKind = "passport" | "visa" | "residence_permit" | "other";

export type DocumentExtract = {
  type: DocumentKind;
  source?: string;
  number?: string;
  country?: string;
  nationality?: string;
  sex?: string;
  date_of_birth?: string;
  place_of_birth?: string;
  address?: string;
  id_card_no?: string;
  authority?: string;
  issued_on?: string;
  expires_on?: string;
  issued_at?: string;
  category?: string;
  entries?: string;
  enter_before?: string;
  duration_of_each_stay?: string;
  passport_no?: string;
  notes?: string;
  /** Set once the teachers of the student's classes have been told. */
  faculty_notified?: boolean;
  /** The faculty member who last updated or verified the record. */
  verified_by?: string | null;
  verified_at?: string | null;
};

export type StudentDocument = {
  id: string;
  file_path: string;
  file_name: string;
  mime_type: string | null;
  uploaded_at: string;
  extract: DocumentExtract;
};

export async function getStudentDocuments(
  supabase: SupabaseClient,
  studentId: string,
): Promise<StudentDocument[]> {
  const { data, error } = await supabase
    .from("documents")
    .select("id, file_path, file_name, mime_type, uploaded_at, ai_extract")
    .eq("owner_id", studentId)
    .is("leave_request_id", null)
    .order("uploaded_at", { ascending: false });

  if (error || !data) return [];

  return data
    .filter((row) => row.ai_extract)
    .map((row) => ({
      id: row.id as string,
      file_path: (row.file_path as string) ?? "",
      file_name: row.file_name as string,
      mime_type: (row.mime_type as string | null) ?? null,
      uploaded_at: row.uploaded_at as string,
      extract: row.ai_extract as DocumentExtract,
    }));
}

export async function getContact(supabase: SupabaseClient, studentId: string) {
  const { data } = await supabase
    .from("profiles")
    .select(
      "phone, full_name, email, student_no, department, university, avatar_url",
    )
    .eq("id", studentId)
    .maybeSingle();

  return {
    phone: (data?.phone as string | null) ?? null,
    full_name: (data?.full_name as string | null) ?? null,
    email: (data?.email as string | null) ?? null,
    student_no: (data?.student_no as string | null) ?? null,
    department: (data?.department as string | null) ?? null,
    university: (data?.university as string | null) ?? null,
    avatar_url: (data?.avatar_url as string | null) ?? null,
  };
}

/** "Bachelor of Science in Software Engineering" — the degree, not just the department. */
export function programmeLabel(contact: {
  university: string | null;
  department: string | null;
}) {
  if (
    contact.university === ZZU_UNIVERSITY &&
    contact.department === zzuProgrammeName
  ) {
    return `Bachelor of Science in ${zzuProgrammeName}`;
  }
  return contact.department;
}

export const zzuProgrammeName = "Software Engineering";

/** Whole days from today until a date; negative when it has already passed. */
export function daysUntil(date: string | undefined, now = new Date()) {
  if (!date) return null;
  const target = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(target.getTime())) return null;
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((target.getTime() - today) / 86_400_000);
}

/** 24 Apr 2029 — the way a document date is printed, not a locale guess. */
export function documentDate(date: string | undefined) {
  if (!date) return null;
  const parsed = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return date;
  return parsed.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function kindLabel(kind: DocumentKind) {
  switch (kind) {
    case "passport":
      return "Passport";
    case "visa":
      return "Visa";
    case "residence_permit":
      return "Residence permit";
    default:
      return "Document";
  }
}

/**
 * What the number on a document is called.
 *
 * A passport, a visa and a residence permit each print a different name on
 * their number. Calling a permit number a visa number was one of the findings
 * of the interface review, so the label follows the document type instead of a
 * passport-or-not test.
 */
export function documentNumberLabel(kind: DocumentKind) {
  switch (kind) {
    case "passport":
      return "Passport number";
    case "visa":
      return "Visa number";
    case "residence_permit":
      return "Permit number";
    default:
      return "Document number";
  }
}

/**
 * A passport, visa or permit number is shown in full only on Profile. Anywhere
 * a screen can be shared or photographed, keep the last four characters and
 * mask the rest, so "NO8049275" reads "•••••9275" and still proves which
 * document the row is about.
 */
export function maskIdentityNumber(value: string) {
  const clean = value.trim();
  if (clean.length <= 4) return "•".repeat(clean.length);
  return `${"•".repeat(Math.min(clean.length - 4, 6))}${clean.slice(-4)}`;
}

