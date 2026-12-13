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

/**
 * Submits one leave request.
 *
 * The leave row is written first, then the evidence is checked and stored in
 * the private bucket. The document row keeps the SHA-256 and the deterministic
 * integrity report; nothing here approves or rejects the student. The teacher
 * still makes the decision, with the reasons in front of them.
 */
export async function submitLeave(formData: FormData) {
  const { supabase, user, profile } = await requireRole("student");

  const limiter = await takeRateLimit(
    supabase,
    `leave:${user.id}`,
    8,
    60 * 60,
  );
  if (!limiter.allowed) {
    throw new Error(
      rateLimitMessage(limiter, "leave submissions") ??
        "Too many leave submissions. Try again later.",
    );
  }

  const from = String(formData.get("from") ?? "");
  const to = String(formData.get("to") ?? "");
  const reason = String(formData.get("reason") ?? "").trim();
  const type = String(formData.get("type") ?? "personal");
  const classId = String(formData.get("class_id") ?? "") || null;

  if (!from || !to || to < from) {
    throw new Error("Choose a valid start and end date.");
  }
  if (reason.length < 5) {
    throw new Error("Write a short reason (at least 5 characters).");
  }

  // A second click on a slow connection used to file the same request twice.
  // If it is already waiting for review, say so instead of adding another.
  const { data: pending } = await supabase
    .from("leave_requests")
    .select("id")
    .eq("student_id", user.id)
    .eq("from_date", from)
    .eq("to_date", to)
    .eq("status", "pending")
    .limit(1);

  if (pending && pending.length > 0) {
    throw new Error(
      "You already have a pending request for these dates. Check “Your requests” below, or choose different dates.",
    );
  }

  const { data: leave, error } = await supabase
    .from("leave_requests")
    .insert({
      student_id: user.id,
      class_id: classId,
      type,
      from_date: from,
      to_date: to,
      reason,
    })
    .select("id")
    .single();

  if (error || !leave) {
    throw new Error(error?.message ?? "Could not submit the request.");
  }

  const raw = formData.get("document");
  if (raw instanceof File && raw.size > 0) {
    const prepared = await prepareUpload(raw);
    if (prepared.error || !prepared.upload) {
      throw new Error(prepared.error ?? "Could not read the attached file.");
    }

    const upload = prepared.upload;
    const fingerprintSha = sha256Hex(upload.bytes);

    // Duplicate detection across all uploads is a security-definer function.
    // On an older database, fall back to the student's own history.
    let duplicateCount = 0;
    const duplicate = await supabase.rpc("document_duplicate_count", {
      p_sha256: fingerprintSha,
    });
    if (!duplicate.error) {
      duplicateCount = Number(duplicate.data ?? 0);
    } else {
      const { data: own } = await supabase
        .from("documents")
        .select("id")
        .eq("owner_id", user.id)
        .eq("sha256", fingerprintSha)
        .limit(1);
      duplicateCount = own?.length ?? 0;
    }

    const perceptualHash = String(formData.get("phash") ?? "").trim() || null;
    const { data: previous } = await supabase
      .from("documents")
      .select("file_name, ai_extract")
      .eq("owner_id", user.id)
      .not("ai_extract", "is", null)
      .limit(100);

    const knownFingerprints = ((previous ?? []) as Record<string, unknown>[])
      .map((row) => {
        const extract = (row.ai_extract ?? {}) as Record<string, unknown>;
        const integrity = (extract.integrity ?? {}) as Record<string, unknown>;
        const hash = integrity.perceptual_hash;
        return typeof hash === "string"
          ? {
              hash,
              file_name: (row.file_name as string | null) ?? null,
            }
          : null;
      })
      .filter((row): row is { hash: string; file_name: string | null } =>
        Boolean(row),
      );

    const report = assessDocument({
      bytes: upload.bytes,
      mimeType: upload.mimeType,
      fileName: upload.fileName,
      studentName: profile.full_name,
      leaveFrom: from,
      leaveTo: to,
      duplicateCount,
      perceptualHash,
      knownFingerprints,
    });

    const path = storagePath("leave", user.id, upload.fileName);
    const uploadError = await uploadPrivate(supabase, path, upload);
    if (uploadError) {
      throw new Error(
        `The request was saved, but the file could not be uploaded: ${uploadError}`,
      );
    }

    const flagged = report.flags.some(
      (flag) => flag.severity === "high" || flag.severity === "warn",
    );

    const { error: documentError } = await supabase.from("documents").insert({
      owner_id: user.id,
      leave_request_id: leave.id,
      bucket: DOCUMENT_BUCKET,
      file_path: path,
      file_name: upload.fileName,
      mime_type: upload.mimeType,
      size_bytes: upload.size,
      sha256: fingerprintSha,
      ai_status: flagged ? "flagged" : "extracted",
      ai_extract: {
        type: "leave_evidence",
        leave_request_id: leave.id,
        integrity: report,
        source: "deterministic",
      },
    });

    if (documentError) {
      await removePrivate(supabase, path);
      throw new Error(
        `The request was saved, but the evidence record failed: ${documentError.message}`,
      );
    }
  }

  // Best effort: a missing notification must not lose the request.
  try {
    await supabase.from("notifications").insert({
      user_id: user.id,
      kind: "leave",
      title: "Leave request submitted",
      body: `${type} leave, ${from} to ${to}. Waiting for review.`,
      link: "/student/leave",
    });
  } catch {
    // The request is already stored.
  }

  revalidatePath("/student/leave");
  revalidatePath("/student");
  revalidatePath("/faculty/leave");
}

/**
 * Withdraws a pending leave request and deletes its evidence file.
 *
 * Requires the `leave_student_delete` policy in db/kenza-ai-documents.sql:
 * only the owner, and only while the request is still pending. A decided
 * request stays on the record.
 */
export async function cancelLeave(formData: FormData) {
  const { supabase, user } = await requireRole("student");
  const id = String(formData.get("id") ?? "");

  const { data: leave } = await supabase
    .from("leave_requests")
    .select("id, student_id, status")
    .eq("id", id)
    .maybeSingle();

  if (!leave || leave.student_id !== user.id) {
    return { ok: false, message: "That request does not exist." };
  }
  if (leave.status !== "pending") {
    return { ok: false, message: "Only a pending request can be withdrawn." };
  }

  const { data: documents } = await supabase
    .from("documents")
    .select("id, file_path")
    .eq("leave_request_id", id)
    .eq("owner_id", user.id);

  const { error } = await supabase.from("leave_requests").delete().eq("id", id);
  if (error) return { ok: false, message: error.message };

  // Document rows cascade away with the request; the stored bytes do not.
  for (const document of documents ?? []) {
    if (document.file_path) await removePrivate(supabase, document.file_path);
  }

  revalidatePath("/student/leave");
  revalidatePath("/student");
  revalidatePath("/faculty/leave");
  return { ok: true, message: "Request withdrawn." };
}
