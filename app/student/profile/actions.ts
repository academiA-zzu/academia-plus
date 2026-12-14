"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { prepareUpload, storagePath, uploadPrivate } from "@/lib/uploads";

const KINDS = new Set(["passport", "visa", "residence_permit", "other"]);
const TYPES = new Set(["application/pdf", "image/jpeg", "image/png"]);

/**
 * Attach a scan to an identity document.
 *
 * If the document's details are already recorded, the scan is attached to that
 * row rather than duplicating it. Only the owner can do this, and the row keeps
 * leave_request_id null so a passport never becomes leave evidence.
 */
export async function uploadIdentityScan(formData: FormData) {
  const { supabase, user } = await requireRole("student");

  const kind = String(formData.get("kind") ?? "other");
  const file = formData.get("file");
  // A renewal can carry a new expiry date. It re-arms the warning cycle and
  // clears the previous verification, so the teacher checks the new document.
  const renewedExpiry = String(formData.get("expires_on") ?? "").trim();

  if (!KINDS.has(kind)) return { error: "Unknown document kind." };
  if (!(file instanceof File) || file.size === 0) {
    return { error: "Choose a file first." };
  }
  if (!TYPES.has(file.type)) {
    return { error: "Upload a PDF, JPG or PNG scan." };
  }
  if (file.size > 8 * 1024 * 1024) {
    return { error: "Keep the scan under 8 MB." };
  }

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
  const path = `${user.id}/identity/${kind}-${Date.now()}-${safeName}`;

  const upload = await supabase.storage
    .from("documents")
    .upload(path, file, { contentType: file.type, upsert: false });

  if (upload.error) return { error: upload.error.message };

  const { data: existing } = await supabase
    .from("documents")
    .select("id, ai_extract")
    .eq("owner_id", user.id)
    .is("leave_request_id", null)
    .filter("ai_extract->>type", "eq", kind)
    .order("uploaded_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  const payload = {
    bucket: "documents",
    file_path: path,
    file_name: file.name,
    mime_type: file.type,
    size_bytes: file.size,
  };

  const previous = (existing?.ai_extract ?? {}) as Record<string, unknown>;
  const extract = {
    ...previous,
    type: kind,
    source: "Scan uploaded by the student",
    ...(renewedExpiry ? { expires_on: renewedExpiry } : {}),
    faculty_notified: false,
    verified_by: null,
    verified_at: null,
  };

  const result = existing
    ? await supabase
        .from("documents")
        .update({ ...payload, ai_extract: extract })
        .eq("id", existing.id)
    : await supabase.from("documents").insert({
        ...payload,
        owner_id: user.id,
        leave_request_id: null,
        ai_status: "pending",
        ai_extract: extract,
      });

  if (result.error) return { error: result.error.message };

  // Tell the teachers of this student's classes that a renewed document is
  // waiting for their verification.
  const { data: me } = await supabase
    .from("profiles")
    .select("full_name, student_no")
    .eq("id", user.id)
    .maybeSingle();
  const { data: memberships } = await supabase
    .from("class_members")
    .select("class_id, classes(faculty_id)")
    .eq("student_id", user.id);

  for (const row of memberships ?? []) {
    const classes = row.classes as unknown as {
      faculty_id: string | null;
    } | null;
    if (!classes?.faculty_id) continue;
    await supabase.rpc("notify_user", {
      target_id: classes.faculty_id,
      kind: "document",
      title: `Renewed document: ${me?.student_no ?? me?.full_name}`,
      body: `${me?.full_name} uploaded a renewed ${kind.replace("_", " ")}${
        renewedExpiry ? ` valid until ${renewedExpiry}` : ""
      }. Please verify it from Study progress.`,
      link: "/faculty/progress",
    });
  }

  revalidatePath("/student/profile");
  revalidatePath("/student");
  return { ok: true };
}

/**
 * Changes the student's own profile photo.
 *
 * This is the one profile field a student may edit besides their phone number.
 * Name, roll number, role, email and account status stay with the registrar and
 * are blocked in Postgres by guard_profile_fields (db/account-control.sql).
 */
export async function uploadAvatar(formData: FormData) {
  const { supabase, user } = await requireRole("student");

  const raw = formData.get("file");
  if (!(raw instanceof File) || raw.size === 0) {
    return { error: "Choose a photo first." };
  }
  if (!/^image\/(jpeg|png)$/i.test(raw.type)) {
    return { error: "Use a JPG or PNG photo." };
  }
  if (raw.size > 5 * 1024 * 1024) {
    return { error: "Keep the photo under 5 MB." };
  }

  const prepared = await prepareUpload(raw);
  if (prepared.error || !prepared.upload) {
    return { error: prepared.error ?? "Could not read that photo." };
  }
  if (prepared.upload.kind !== "image") {
    return { error: "Use a JPG or PNG photo." };
  }

  const path = storagePath("profile", user.id, prepared.upload.fileName);
  const uploadError = await uploadPrivate(supabase, path, prepared.upload);
  if (uploadError) return { error: uploadError };

  const { error } = await supabase
    .from("profiles")
    .update({ avatar_url: path, updated_at: new Date().toISOString() })
    .eq("id", user.id);

  if (error) return { error: error.message };

  revalidatePath("/student/profile");
  revalidatePath("/student");
  return { ok: true };
}
