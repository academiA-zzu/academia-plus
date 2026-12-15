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

export type LeaveErrorCode =
  | "invalid-dates"
  | "reason-too-short"
  | "duplicate"
  | "rate-limit"
  | "insert-failed"
  | "file-unreadable"
  | "upload-failed"
  | "evidence-failed";

/**
 * A refusal is a value, not an exception.
 *
 * Next.js hides the message of an error thrown inside a server action in a
 * production build ("An error occurred in the Server Components render…"), so
 * a duplicate date reached the tester as an unreadable crash (DEF-07). The
 * action now returns the reason and the form shows it.
 */
export type LeaveResult =
  | { ok: true }
  | {
      ok: false;
      code: LeaveErrorCode;
      message: string;
      from?: string;
      to?: string;
    };

/**
 * Submits one leave request.
 *
 * The leave row is written first, then the evidence is checked and stored in
 * the private bucket. The document row keeps the SHA-256 and the deterministic
 * integrity report; nothing here approves or rejects the student. The teacher
 * still makes the decision, with the reasons in front of them.
 */
export async function submitLeave(formData: FormData): Promise<LeaveResult> {
  const { supabase, user, profile } = await requireRole("student");

  const limiter = await takeRateLimit(
    supabase,
    `leave:${user.id}`,
    8,
    60 * 60,
  );
  if (!limiter.allowed) {
    return {
      ok: false,
      code: "rate-limit",
      message:
        rateLimitMessage(limiter, "leave submissions") ??
        "Too many leave submissions. Try again later.",
    };
  }

  const from = String(formData.get("from") ?? "");
  const to = String(formData.get("to") ?? "");
  const reason = String(formData.get("reason") ?? "").trim();
  const type = String(formData.get("type") ?? "personal");
  const classId = String(formData.get("class_id") ?? "") || null;

  if (!from || !to || to < from) {
    return {
      ok: false,
      code: "invalid-dates",
      message: "Choose a valid start and end date.",
    };
  }
  if (reason.length < 5) {
    return {
      ok: false,
      code: "reason-too-short",
      message: "Write a short reason (at least 5 characters).",
    };
  }

  // A second click on a slow connection used to file the same request twice.
  // A date that already has a pending or approved request is refused here, and
  // the form says which dates are taken instead of showing a server crash.
  const { data: taken } = await supabase
    .from("leave_requests")
    .select("from_date, to_date, status")
    .eq("student_id", user.id)
    .lte("from_date", to)
    .gte("to_date", from)
    .in("status", ["pending", "approved"])
    .order("from_date", { ascending: true })
    .limit(1);

  const overlap = taken?.[0];
  if (overlap) {
    return {
      ok: false,
      code: "duplicate",
      message: `You already have a request covering ${overlap.from_date}.`,
      from: overlap.from_date,
      to: overlap.to_date,
    };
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
    return {
      ok: false,
      code: "insert-failed",
      message: error?.message ?? "Could not submit the request.",
    };
  }

  const raw = formData.get("document");
  if (raw instanceof File && raw.size > 0) {
    const prepared = await prepareUpload(raw);
    if (prepared.error || !prepared.upload) {
      return {
        ok: false,
        code: "file-unreadable",
        message: prepared.error ?? "Could not read the attached file.",
      };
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
      return {
        ok: false,
        code: "upload-failed",
        message: `The request was saved, but the file could not be uploaded: ${uploadError}`,
      };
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
      return {
        ok: false,
        code: "evidence-failed",
        message: `The request was saved, but the evidence record failed: ${documentError.message}`,
      };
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
  return { ok: true };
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
