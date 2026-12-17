import type { SupabaseClient } from "@supabase/supabase-js";
import {
  daysUntil,
  documentDate,
  getContact,
  getStudentDocuments,
  kindLabel,
  type DocumentExtract,
  type StudentDocument,
} from "@/lib/student-records";

/** A document warns its owner this many days before it expires. */
export const DOCUMENT_WARNING_DAYS = 30;

export type ExpiringDocument = {
  document: StudentDocument;
  days: number;
};

/**
 * Which documents expire within the warning window.
 *
 * Only a real expiry date counts: a residence permit or passport has one, an X1
 * visa does not (its "enter before" is an entry deadline), so nobody is told to
 * renew something the document never promised.
 */
export function expiringDocuments(
  documents: StudentDocument[],
  now = new Date(),
): ExpiringDocument[] {
  return documents
    .map((document) => ({
      document,
      days: daysUntil(document.extract.expires_on, now),
    }))
    .filter(
      (item): item is ExpiringDocument =>
        item.days !== null &&
        item.days >= 0 &&
        item.days <= DOCUMENT_WARNING_DAYS,
    )
    .sort((a, b) => a.days - b.days);
}

/**
 * Warn the student, and warn the teachers of their classes.
 *
 * The student's own alert is deduplicated by title, so a page reload never
 * repeats it. The teacher alert is sent once per document and then marked on
 * the document row itself, because a student cannot read a teacher's
 * notifications to check whether it was already sent.
 *
 * notify_user() still applies its own rule: only a teacher who shares a class
 * with the student can be written to.
 */
export async function notifyDocumentExpiries(
  supabase: SupabaseClient,
  studentId: string,
): Promise<ExpiringDocument[]> {
  const documents = await getStudentDocuments(supabase, studentId);
  const soon = expiringDocuments(documents);
  if (soon.length === 0) return soon;

  const contact = await getContact(supabase, studentId);

  const { data: memberships } = await supabase
    .from("class_members")
    .select("class_id, classes(faculty_id)")
    .eq("student_id", studentId);

  const facultyIds = new Set<string>();
  for (const row of memberships ?? []) {
    const classes = row.classes as unknown as {
      faculty_id: string | null;
    } | null;
    if (classes?.faculty_id) facultyIds.add(classes.faculty_id);
  }

  for (const { document, days } of soon) {
    const extract: DocumentExtract = document.extract;
    const kind = kindLabel(extract.type);
    const expiry = extract.expires_on as string;
    const readable = documentDate(expiry) ?? expiry;
    const title = `${kind} expires on ${readable}`;

    const { data: existing } = await supabase
      .from("notifications")
      .select("id")
      .eq("user_id", studentId)
      .eq("title", title)
      .limit(1);

    if (!existing || existing.length === 0) {
      await supabase.from("notifications").insert({
        user_id: studentId,
        kind: "document",
        title,
        body: `${days} days left. Renew it in time, then ask your teacher to update the document on your profile.`,
        link: "/student/profile",
      });
    }

    if (extract.faculty_notified) continue;

    // Claim the document before writing to anyone. React can render a page
    // twice, and two requests can overlap; only the request that actually flips
    // this flag is allowed to notify the teachers, so nobody gets duplicates.
    const { data: claimed } = await supabase
      .from("documents")
      .update({ ai_extract: { ...extract, faculty_notified: true } })
      .eq("id", document.id)
      .filter("ai_extract->>faculty_notified", "is", "null")
      .select("id");

    if (!claimed || claimed.length === 0) continue;

    for (const facultyId of facultyIds) {
      await supabase.rpc("notify_user", {
        target_id: facultyId,
        kind: "document",
        title: `Document renewal: ${contact.student_no ?? contact.full_name}`,
        body: `${contact.full_name} (${contact.student_no ?? "no ID"}) must renew their ${kind.toLowerCase()} before ${readable} — ${days} days left.`,
        link: "/faculty/progress",
      });
    }
  }

  return soon;
}
