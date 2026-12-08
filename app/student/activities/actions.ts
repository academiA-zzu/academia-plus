"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { assessDocument, sha256Hex } from "@/lib/document-integrity";
import { rateLimitMessage, takeRateLimit } from "@/lib/rate-limit";
import {
  DOCUMENT_BUCKET,
  prepareUpload,
  removePrivate,
  storagePath,
  uploadPrivate,
} from "@/lib/uploads";

export type ActivityState = { ok: boolean; message: string };

const CATEGORIES = ["academic", "co_curricular"] as const;

/**
 * Adds one activity record for the signed-in student.
 *
 * The evidence file is optional. When one is supplied it follows the same
 * private-upload path as leave evidence: type and size checked on the server,
 * SHA-256 stored, deterministic integrity report attached, and the bucket path
 * generated here rather than taken from the browser.
 */
export async function addActivity(
  formData: FormData,
): Promise<ActivityState> {
  const { supabase, user, profile } = await requireRole("student");

  const limiter = await takeRateLimit(
    supabase,
    `activity:${user.id}`,
    12,
    60 * 60,
  );
  if (!limiter.allowed) {
    return {
      ok: false,
      message:
        rateLimitMessage(limiter, "activity submissions") ??
        "Too many activity submissions. Try again later.",
    };
  }

  const title = String(formData.get("title") ?? "").trim();
  const category = String(formData.get("category") ?? "co_curricular");
  const role = String(formData.get("role") ?? "").trim();
  const date = String(formData.get("date") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();

  if (title.length < 3) {
    return { ok: false, message: "Write the activity title." };
  }
  if (!CATEGORIES.includes(category as (typeof CATEGORIES)[number])) {
    return { ok: false, message: "Choose academic or co-curricular." };
  }
  if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return { ok: false, message: "Choose a valid activity date." };
  }

  const { data: activity, error } = await supabase
    .from("activities")
    .insert({
      student_id: user.id,
      title,
      category,
      role_in_event: role || null,
      activity_date: date || null,
      description: description || null,
    })
    .select("id")
    .single();

  if (error || !activity) {
    return {
      ok: false,
      message: error?.message ?? "Could not save the activity.",
    };
  }

  const raw = formData.get("evidence");
  if (raw instanceof File && raw.size > 0) {
    const prepared = await prepareUpload(raw);
    if (prepared.error || !prepared.upload) {
      await supabase.from("activities").delete().eq("id", activity.id);
      return {
        ok: false,
        message: prepared.error ?? "Could not read the evidence file.",
      };
    }

    const upload = prepared.upload;
    const sha = sha256Hex(upload.bytes);
    const perceptualHash =
      String(formData.get("phash") ?? "").trim() || null;

    let duplicateCount = 0;
    const duplicate = await supabase.rpc("document_duplicate_count", {
      p_sha256: sha,
    });
    if (!duplicate.error) {
      duplicateCount = Number(duplicate.data ?? 0);
    } else {
      const { data: own } = await supabase
        .from("documents")
        .select("id")
        .eq("owner_id", user.id)
        .eq("sha256", sha)
        .limit(1);
      duplicateCount = own?.length ?? 0;
    }

    const report = assessDocument({
      bytes: upload.bytes,
      mimeType: upload.mimeType,
      fileName: upload.fileName,
      studentName: profile.full_name,
      duplicateCount,
      perceptualHash,
    });

    const path = storagePath("activity", user.id, upload.fileName);
    const uploadError = await uploadPrivate(supabase, path, upload);
    if (uploadError) {
      await supabase.from("activities").delete().eq("id", activity.id);
      return {
        ok: false,
        message: `The activity could not be saved with its evidence: ${uploadError}`,
      };
    }

    const flagged = report.flags.some(
      (flag) => flag.severity === "high" || flag.severity === "warn",
    );

    const { error: documentError } = await supabase.from("documents").insert({
      owner_id: user.id,
      bucket: DOCUMENT_BUCKET,
      file_path: path,
      file_name: upload.fileName,
      mime_type: upload.mimeType,
      size_bytes: upload.size,
      sha256: sha,
      ai_status: flagged ? "flagged" : "extracted",
      ai_extract: {
        type: "activity_evidence",
        activity_id: activity.id,
        integrity: report,
        source: "deterministic",
      },
    });

    if (documentError) {
      await removePrivate(supabase, path);
      await supabase.from("activities").delete().eq("id", activity.id);
      return {
        ok: false,
        message: `The evidence record could not be saved: ${documentError.message}`,
      };
    }

    await supabase
      .from("activities")
      .update({ evidence_path: path })
      .eq("id", activity.id);
  }

  revalidatePath("/student/activities");
  revalidatePath("/student");
  revalidatePath("/faculty/activities");
  return {
    ok: true,
    message: "Activity saved. It is pending until a teacher verifies it.",
  };
}

/** A student can withdraw an activity while it is still pending. */
export async function deleteActivity(
  formData: FormData,
): Promise<ActivityState> {
  const { supabase, user } = await requireRole("student");
  const id = String(formData.get("id") ?? "");

  const { data: activity } = await supabase
    .from("activities")
    .select("id, student_id, verified_at")
    .eq("id", id)
    .maybeSingle();

  if (!activity || activity.student_id !== user.id) {
    return { ok: false, message: "That activity does not exist." };
  }
  if (activity.verified_at) {
    return {
      ok: false,
      message: "A verified activity cannot be deleted. Ask your teacher.",
    };
  }

  const { data: documents } = await supabase
    .from("documents")
    .select("id, file_path")
    .eq("owner_id", user.id)
    .filter("ai_extract->>activity_id", "eq", id);

  const { error } = await supabase.from("activities").delete().eq("id", id);
  if (error) return { ok: false, message: error.message };

  for (const document of documents ?? []) {
    if (document.file_path) await removePrivate(supabase, document.file_path);
  }
  if (documents?.length) {
    await supabase
      .from("documents")
      .delete()
      .in(
        "id",
        documents.map((document) => document.id),
      );
  }

  revalidatePath("/student/activities");
  revalidatePath("/student");
  return { ok: true, message: "Activity withdrawn." };
}
