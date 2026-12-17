"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { facultyTeachesStudent } from "@/lib/identity-access";
import {
  kindLabel,
  type DocumentExtract,
  type DocumentKind,
} from "@/lib/student-records";
import {
  DOCUMENT_BUCKET,
  prepareUpload,
  storagePath,
  uploadPrivate,
} from "@/lib/uploads";

const KINDS: DocumentKind[] = ["passport", "visa", "residence_permit", "other"];

/** Fields a teacher may edit for each kind of identity document. */
const EDITABLE: Record<DocumentKind, string[]> = {
  passport: [
    "number",
    "country",
    "nationality",
    "sex",
    "date_of_birth",
    "place_of_birth",
    "address",
    "id_card_no",
    "authority",
    "issued_on",
    "issued_at",
    "expires_on",
    "notes",
  ],
  visa: [
    "number",
    "category",
    "entries",
    "country",
    "issued_on",
    "issued_at",
    "enter_before",
    "duration_of_each_stay",
    "passport_no",
    "notes",
  ],
  residence_permit: [
    "number",
    "category",
    "issued_on",
    "expires_on",
    "issued_at",
    "authority",
    "notes",
  ],
  other: ["number", "issued_on", "expires_on", "authority", "notes"],
};

const DATE_FIELDS = new Set([
  "date_of_birth",
  "issued_on",
  "expires_on",
  "enter_before",
]);

function go(studentId: string, params: string): never {
  redirect(`/faculty/students/${studentId}${params}`);
}

function fail(studentId: string, message: string, anchor = ""): never {
  go(
    studentId,
    `?error=${encodeURIComponent(message)}${anchor ? `#${anchor}` : ""}`,
  );
}

/**
 * Faculty update a student's identity document (passport, visa, permit).
 *
 * Students see these details read-only and administrators have no access, so
 * this is the only place they change. The teacher must share a class with the
 * student; the service-role client is used only after that check passes.
 */
export async function saveStudentIdentity(formData: FormData): Promise<void> {
  const { supabase, user } = await requireRole("faculty");
  const studentId = String(formData.get("studentId") ?? "");
  const kind = String(formData.get("kind") ?? "") as DocumentKind;
  if (!studentId || !KINDS.includes(kind)) {
    fail(studentId, "Invalid request.");
  }

  if (!(await facultyTeachesStudent(supabase, user.id, studentId))) {
    fail(studentId, "That student is not on one of your class rosters.");
  }

  const admin = createAdminClient();
  if (!admin) {
    fail(studentId, "Identity updates are not configured on this server.");
  }

  const { data: rows } = await admin
    .from("documents")
    .select("id, ai_extract")
    .eq("owner_id", studentId)
    .is("leave_request_id", null)
    .order("uploaded_at", { ascending: false });

  const existing =
    (rows ?? []).find(
      (row) => ((row.ai_extract ?? {}) as DocumentExtract).type === kind,
    ) ?? null;

  const previous = (existing?.ai_extract ?? {}) as DocumentExtract;
  const next: DocumentExtract = {
    ...previous,
    type: kind,
    source: "Updated by faculty",
  };
  const writable = next as unknown as Record<string, unknown>;

  for (const field of EDITABLE[kind]) {
    const raw = String(formData.get(field) ?? "").trim();
    if (!raw) {
      delete writable[field];
      continue;
    }
    if (DATE_FIELDS.has(field) && !/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
      fail(
        studentId,
        `Use YYYY-MM-DD for ${field.replace(/_/g, " ")}.`,
        kind,
      );
    }
    if (raw.length > 600) {
      fail(studentId, "One of the fields is too long.", kind);
    }
    writable[field] = raw;
  }

  next.verified_by = user.id;
  next.verified_at = new Date().toISOString();
  next.faculty_notified = false;

  const payload: Record<string, unknown> = {
    ai_status: "extracted",
    ai_extract: next,
  };

  const file = formData.get("scan");
  if (file instanceof File && file.size > 0) {
    const prepared = await prepareUpload(file);
    if (prepared.error || !prepared.upload) {
      fail(studentId, prepared.error ?? "Could not read that scan.", kind);
    }
    const path = storagePath("identity", studentId, prepared.upload.fileName);
    const uploadError = await uploadPrivate(admin, path, prepared.upload);
    if (uploadError) fail(studentId, uploadError, kind);
    payload.bucket = DOCUMENT_BUCKET;
    payload.file_path = path;
    payload.file_name = prepared.upload.fileName;
    payload.mime_type = prepared.upload.mimeType;
    payload.size_bytes = prepared.upload.size;
  }

  const result = existing
    ? await admin.from("documents").update(payload).eq("id", existing.id)
    : await admin.from("documents").insert({
        owner_id: studentId,
        leave_request_id: null,
        file_path: "",
        file_name: `${kindLabel(kind)} — recorded by faculty`,
        ...payload,
      });

  if (result.error) fail(studentId, result.error.message, kind);

  revalidatePath(`/faculty/students/${studentId}`);
  revalidatePath("/faculty/progress");
  revalidatePath("/student/profile");
  revalidatePath("/student");
  go(studentId, `?saved=${kind}#${kind}`);
}

/** Faculty update the contact phone number shown on the student's profile. */
export async function saveStudentPhone(formData: FormData): Promise<void> {
  const { supabase, user } = await requireRole("faculty");
  const studentId = String(formData.get("studentId") ?? "");
  const phone = String(formData.get("phone") ?? "").trim();

  if (!studentId) fail(studentId, "Invalid request.");
  if (phone && !/^[0-9+\-\s()]{5,24}$/.test(phone)) {
    fail(
      studentId,
      "Use digits, spaces, +, - or parentheses for the phone number.",
      "contact",
    );
  }
  if (!(await facultyTeachesStudent(supabase, user.id, studentId))) {
    fail(studentId, "That student is not on one of your class rosters.");
  }

  const admin = createAdminClient();
  if (!admin) {
    fail(studentId, "Profile updates are not configured on this server.");
  }

  const { error } = await admin
    .from("profiles")
    .update({ phone: phone || null, updated_at: new Date().toISOString() })
    .eq("id", studentId)
    .eq("role", "student");

  if (error) fail(studentId, error.message, "contact");

  revalidatePath(`/faculty/students/${studentId}`);
  revalidatePath("/student/profile");
  revalidatePath("/student");
  go(studentId, "?saved=contact#contact");
}
