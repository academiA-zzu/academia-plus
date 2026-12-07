"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";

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

  const result = existing
    ? await supabase.from("documents").update(payload).eq("id", existing.id)
    : await supabase.from("documents").insert({
        ...payload,
        owner_id: user.id,
        leave_request_id: null,
        ai_status: "pending",
        ai_extract: { type: kind, source: "Scan uploaded by the student" },
      });

  if (result.error) return { error: result.error.message };

  revalidatePath("/student/profile");
  revalidatePath("/student");
  return { ok: true };
}
