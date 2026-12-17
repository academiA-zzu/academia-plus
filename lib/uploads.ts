/**
 * Upload rules shared by leave evidence and activity evidence.
 *
 * A file is checked on the server even when the form already checked it in the
 * browser: the browser check is a convenience, the server check is the rule.
 * Only PDF, JPEG and PNG are accepted, at most 10 MB, and the stored path is
 * generated here instead of trusting a name from the client.
 */
import type { SupabaseClient } from "@supabase/supabase-js";

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
export const DOCUMENT_BUCKET = "documents";

export const ALLOWED_MIME = [
  "application/pdf",
  "image/jpeg",
  "image/png",
] as const;

export type UploadKind = "pdf" | "image";

export type PreparedUpload = {
  bytes: Uint8Array;
  mimeType: string;
  fileName: string;
  size: number;
  kind: UploadKind;
};

export function uploadKind(
  mimeType: string | null | undefined,
  fileName: string,
): UploadKind | null {
  const type = (mimeType ?? "").toLowerCase();
  if (type === "application/pdf" || /\.pdf$/i.test(fileName)) return "pdf";
  if (
    type === "image/jpeg" ||
    type === "image/png" ||
    /\.(jpe?g|png)$/i.test(fileName)
  ) {
    return "image";
  }
  return null;
}

export function validateUpload(input: {
  mimeType: string | null | undefined;
  fileName: string;
  size: number;
}): string | null {
  if (!input.fileName) return "Choose a file first.";
  if (input.size <= 0) return "That file is empty.";
  if (input.size > MAX_UPLOAD_BYTES) {
    return "That file is larger than 10 MB. Compress the scan or upload a smaller copy.";
  }
  if (!uploadKind(input.mimeType, input.fileName)) {
    return "Only PDF, JPEG and PNG files are accepted.";
  }
  return null;
}

/** A storage-safe name: no folders, quotes, spaces or non-ASCII surprises. */
export function safeFileName(name: string) {
  const base = name
    .split(/[\\/]/)
    .pop()
    ?.normalize("NFKD")
    .replace(/[^\w.\- ]+/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^[-.]+|[-.]+$/g, "")
    .slice(0, 90);
  return base || "document";
}

export function storagePath(
  area: "leave" | "activity" | "profile" | "identity",
  userId: string,
  fileName: string,
) {
  const stamp = Date.now();
  // The bucket policy keys on the first folder being the owner's auth.uid(),
  // the same layout the identity-scan upload already uses.
  return `${userId}/${area}/${stamp}-${safeFileName(fileName)}`;
}

/**
 * Check the first bytes, not the browser-supplied MIME string. A file renamed
 * from `.exe` to `.pdf` has no `%PDF-` header, and an HTML file called `.png`
 * does not start with the PNG signature.
 */
export function sniffMime(bytes: Uint8Array): string | null {
  if (bytes.length >= 5) {
    const head = String.fromCharCode(...bytes.slice(0, 5));
    if (head === "%PDF-") return "application/pdf";
  }
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return "image/png";
  }
  if (
    bytes.length >= 3 &&
    bytes[0] === 0xff &&
    bytes[1] === 0xd8 &&
    bytes[2] === 0xff
  ) {
    return "image/jpeg";
  }
  return null;
}

/** The declared type, the extension and the real bytes must agree. */
export function contentTypeError(
  declared: string | null | undefined,
  fileName: string,
  bytes: Uint8Array,
): string | null {
  const declaredKind = uploadKind(declared, fileName);
  const actual = sniffMime(bytes);
  if (!declaredKind) {
    return "Only PDF, JPEG and PNG files are accepted.";
  }
  if (!actual) {
    return "The file content is not a PDF, JPEG or PNG. Rename it to the real type or export it again.";
  }
  if (declaredKind === "image" && actual === "application/pdf") {
    return "The file says image but its content is a PDF. Upload the original file.";
  }
  if (declaredKind === "pdf" && actual !== "application/pdf") {
    return "The file says PDF but its content is not a PDF. Upload the original file.";
  }
  return null;
}

export async function prepareUpload(
  file: File,
): Promise<{ upload?: PreparedUpload; error?: string }> {
  const error = validateUpload({
    mimeType: file.type,
    fileName: file.name,
    size: file.size,
  });
  if (error) return { error };

  const kind = uploadKind(file.type, file.name);
  if (!kind) return { error: "Only PDF, JPEG and PNG files are accepted." };

  const bytes = new Uint8Array(await file.arrayBuffer());
  const signatureError = contentTypeError(file.type, file.name, bytes);
  if (signatureError) return { error: signatureError };

  const mimeType = sniffMime(bytes) ?? file.type;

  return {
    upload: {
      bytes,
      mimeType,
      fileName: file.name,
      size: file.size,
      kind,
    },
  };
}

/**
 * Upload to the private bucket. The path is unique per user and per upload,
 * so two students who both submit `certificate.pdf` can never overwrite each
 * other. `upsert` is false on purpose.
 */
export async function uploadPrivate(
  supabase: SupabaseClient,
  path: string,
  upload: PreparedUpload,
) {
  const { error } = await supabase.storage
    .from(DOCUMENT_BUCKET)
    .upload(path, Buffer.from(upload.bytes), {
      contentType: upload.mimeType,
      upsert: false,
    });
  return error?.message ?? null;
}

export async function removePrivate(supabase: SupabaseClient, path: string) {
  try {
    await supabase.storage.from(DOCUMENT_BUCKET).remove([path]);
  } catch {
    // A leftover file is not worth failing the request over.
  }
}
