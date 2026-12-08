/**
 * Document integrity pre-check — deterministic, explainable checks.
 *
 * This module never decides whether a document is genuine. It records what a
 * computer can actually see: a duplicate hash, a near-duplicate image, an
 * editing tool in the file metadata, a creation date outside the requested
 * leave dates, or a PDF that could not be read. The teacher decides.
 *
 * See docs/document-integrity.md for the claims this deliberately does not
 * make (a seal is not authenticated, a signature is not verified, liveness is
 * not measured).
 */
import { createHash } from "node:crypto";

export type IntegritySeverity = "info" | "warn" | "high";

export type IntegrityFlag = {
  code: string;
  label: string;
  detail: string;
  severity: IntegritySeverity;
};

export type DocumentMetadata = {
  producer: string | null;
  creator: string | null;
  author: string | null;
  creationDate: string | null;
  modifiedDate: string | null;
  pages: number | null;
  encrypted: boolean;
  editingTool: string | null;
};

export type IntegrityReport = {
  source: "deterministic";
  checked_at: string;
  risk: number;
  flags: IntegrityFlag[];
  metadata: DocumentMetadata;
  /** No liveness or seal authentication is attempted. */
  stamp: "not_checked";
  perceptual_hash: string | null;
  sha256: string;
};

export type KnownFingerprint = {
  hash: string;
  file_name?: string | null;
};

export type IntegrityInput = {
  bytes: Uint8Array;
  mimeType: string;
  fileName: string;
  studentName?: string | null;
  leaveFrom?: string | null;
  leaveTo?: string | null;
  duplicateCount?: number;
  perceptualHash?: string | null;
  knownFingerprints?: KnownFingerprint[];
  now?: Date;
};

const EDITING_TOOLS =
  /photoshop|gimp|canva|pixlr|paint\.net|affinity|illustrator|inkscape|sejda|ilovepdf|smallpdf|pdf24|preview|paint|photopea/i;

const SUSPICIOUS_NAME =
  /screenshot|screen shot|whatsapp|telegram|img[-_ ]?\d|photo[-_ ]?\d|copy(?: of)?/i;

function latin1(bytes: Uint8Array): string {
  // PDF information dictionaries are ASCII/latin-1 even inside a binary file.
  return Buffer.from(bytes).toString("latin1");
}

function pdfString(block: string): string | null {
  const match = block.match(/\(([^)]{1,400})\)/);
  return match ? match[1].replace(/\\([()\\])/g, "$1").trim() : null;
}

function firstMatch(source: string, pattern: RegExp): string | null {
  const match = source.match(pattern);
  return match ? (match[1] ?? null) : null;
}

/** Read the metadata fields a PDF exposes without a rendering engine. */
export function extractPdfMetadata(bytes: Uint8Array): DocumentMetadata {
  const head = latin1(bytes.slice(0, Math.min(bytes.length, 3_000_000)));
  const producerBlock = head.match(/\/Producer\s*(\([^)]*\)|<[^>]*>)/i)?.[0] ?? "";
  const creatorBlock = head.match(/\/Creator\s*(\([^)]*\)|<[^>]*>)/i)?.[0] ?? "";
  const authorBlock = head.match(/\/Author\s*(\([^)]*\)|<[^>]*>)/i)?.[0] ?? "";

  const producer =
    pdfString(producerBlock) ??
    firstMatch(head, /<xmp:CreatorTool>([^<]{1,200})<\/xmp:CreatorTool>/i);
  const creator = pdfString(creatorBlock);
  const author = pdfString(authorBlock);
  const xmpTool = firstMatch(
    head,
    /<(?:xmp:)?CreatorTool>([^<]{1,200})<\/(?:xmp:)?CreatorTool>/i,
  );

  const creationRaw =
    firstMatch(head, /\/CreationDate\s*\(([^)]{1,80})\)/i) ??
    firstMatch(head, /<xmp:CreateDate>([^<]{1,80})<\/xmp:CreateDate>/i);
  const modifiedRaw =
    firstMatch(head, /\/ModDate\s*\(([^)]{1,80})\)/i) ??
    firstMatch(head, /<xmp:ModifyDate>([^<]{1,80})<\/xmp:ModifyDate>/i);

  const pages = (head.match(/\/Type\s*\/Page\b/g) ?? []).length;
  const encrypted = /\/Encrypt\b/.test(head);
  const tool = [producer, creator, xmpTool].filter(Boolean).join(" ").trim();

  return {
    producer,
    creator,
    author,
    creationDate: parsePdfDate(creationRaw),
    modifiedDate: parsePdfDate(modifiedRaw),
    pages: pages > 0 ? pages : null,
    encrypted,
    editingTool: EDITING_TOOLS.test(tool) ? tool : null,
  };
}

/** `D:20261103124500+08'00'` (or an ISO date) to an ISO instant. */
export function parsePdfDate(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const cleaned = raw.trim().replace(/^D:/i, "");
  const match = cleaned.match(
    /^(\d{4})(\d{2})?(\d{2})?(\d{2})?(\d{2})?(\d{2})?/,
  );
  if (!match) {
    const parsed = new Date(cleaned);
    return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
  }
  const [, y, mo = "01", d = "01", h = "00", mi = "00", s = "00"] = match;
  const iso = `${y}-${mo}-${d}T${h}:${mi}:${s}Z`;
  const parsed = new Date(iso);
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
}

/** SHA-256 of the exact bytes, lower-case hex. */
export function sha256Hex(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

function dayValue(value: string | null | undefined): number | null {
  if (!value) return null;
  const date = new Date(`${value.slice(0, 10)}T00:00:00Z`);
  return Number.isNaN(date.getTime()) ? null : date.getTime();
}

/** True when a document date sits outside the leave range plus a grace period. */
export function dateOutsideRange(
  documentDate: string | null,
  leaveFrom: string | null | undefined,
  leaveTo: string | null | undefined,
  graceDays = 30,
) {
  const document = dayValue(documentDate);
  const from = dayValue(leaveFrom);
  const to = dayValue(leaveTo);
  if (document === null || from === null || to === null) return false;
  const grace = graceDays * 86_400_000;
  return document < from - grace || document > to + grace;
}

function popcount(value: bigint) {
  let count = 0;
  let current = value;
  while (current > 0n) {
    count += Number(current & 1n);
    current >>= 1n;
  }
  return count;
}

/** Hamming distance between two 16-character hex perceptual hashes. */
export function hashDistance(a: string, b: string): number | null {
  const clean = (value: string) => value.trim().toLowerCase().replace(/^0x/, "");
  const left = clean(a);
  const right = clean(b);
  if (!/^[0-9a-f]{8,64}$/.test(left) || !/^[0-9a-f]{8,64}$/.test(right)) {
    return null;
  }
  const length = Math.max(left.length, right.length);
  return popcount(
    BigInt(`0x${left.padStart(length, "0")}`) ^
      BigInt(`0x${right.padStart(length, "0")}`),
  );
}

function riskScore(flags: IntegrityFlag[]) {
  const weight = { info: 5, warn: 20, high: 45 } as const;
  return Math.min(
    100,
    flags.reduce((total, flag) => total + weight[flag.severity], 0),
  );
}

/**
 * Run every deterministic check and return flags with reasons.
 * The order is stable so the teacher's screen and the tests agree.
 */
export function assessDocument(input: IntegrityInput): IntegrityReport {
  const flags: IntegrityFlag[] = [];
  const isPdf =
    input.mimeType === "application/pdf" ||
    /\.pdf$/i.test(input.fileName.trim());
  const metadata = isPdf
    ? extractPdfMetadata(input.bytes)
    : {
        producer: null,
        creator: null,
        author: null,
        creationDate: null,
        modifiedDate: null,
        pages: null,
        encrypted: false,
        editingTool: null,
      };

  if ((input.duplicateCount ?? 0) > 0) {
    flags.push({
      code: "duplicate_file",
      label: "Same file already uploaded",
      detail: `An identical SHA-256 file exists ${input.duplicateCount} time${
        input.duplicateCount === 1 ? "" : "s"
      } in the upload history. A reused certificate is worth a question, not an automatic refusal.`,
      severity: "high",
    });
  }

  if (input.perceptualHash && input.knownFingerprints?.length) {
    let closest: { distance: number; name?: string | null } | null = null;
    for (const known of input.knownFingerprints) {
      const distance = hashDistance(input.perceptualHash, known.hash);
      if (distance === null) continue;
      if (!closest || distance < closest.distance) {
        closest = { distance, name: known.file_name };
      }
    }
    if (closest && closest.distance <= 8) {
      flags.push({
        code: "duplicate_visual",
        label: "Visually similar image already uploaded",
        detail: `The image fingerprint is ${closest.distance} bit${
          closest.distance === 1 ? "" : "s"
        } away from ${
          closest.name ? `“${closest.name}”` : "an earlier upload"
        }. This catches a crop or a re-photograph, but it cannot prove the document is fake.`,
        severity: "high",
      });
    }
  }

  if (metadata.editingTool) {
    flags.push({
      code: "edited_metadata",
      label: "Made with an image or PDF editor",
      detail: `The file metadata names “${metadata.editingTool}”. A scanned certificate normally comes from a scanner or phone camera, not a design tool.`,
      severity: "warn",
    });
  }

  if (metadata.encrypted) {
    flags.push({
      code: "encrypted_pdf",
      label: "PDF is encrypted",
      detail:
        "The file could not be read in full because it is encrypted. Ask for an unlocked copy if the details matter.",
      severity: "warn",
    });
  }

  const documentDate = metadata.creationDate ?? metadata.modifiedDate;
  if (
    dateOutsideRange(documentDate, input.leaveFrom, input.leaveTo) &&
    documentDate
  ) {
    flags.push({
      code: "date_outside_range",
      label: "File date is outside the leave range",
      detail: `The PDF metadata says ${documentDate.slice(
        0,
        10,
      )}, outside the requested dates (${input.leaveFrom} to ${input.leaveTo}). A scan made later can explain this, so the teacher decides.`,
      severity: "warn",
    });
  }

  if (isPdf && !metadata.producer && !metadata.creator && !metadata.editingTool) {
    flags.push({
      code: "metadata_missing",
      label: "PDF metadata is missing",
      detail:
        "No producer or creator tag was found. That is common after printing to PDF and is not proof of tampering.",
      severity: "info",
    });
  }

  if (SUSPICIOUS_NAME.test(input.fileName)) {
    flags.push({
      code: "screenshot_name",
      label: "File name looks like a screenshot or chat export",
      detail: `“${input.fileName}” may be a screenshot. Ask for the original scan if the evidence is central to the decision.`,
      severity: "info",
    });
  }

  if (input.studentName) {
    const haystack = latin1(input.bytes.slice(0, 1_000_000)).toLowerCase();
    const tokens = input.studentName
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((token) => token.length >= 4);
    const found = tokens.filter((token) => haystack.includes(token)).length;
    if (tokens.length >= 2 && found === 0) {
      flags.push({
        code: "name_not_verified",
        label: "Student name not found in the file",
        detail:
          "The name was not visible in the uncompressed part of the file. The system does not run OCR, so check the copy yourself.",
        severity: "info",
      });
    }
  }

  if (!isPdf && !input.perceptualHash) {
    flags.push({
      code: "no_visual_fingerprint",
      label: "No image fingerprint",
      detail:
        "This image did not produce a perceptual hash, so a re-photographed copy cannot be compared automatically.",
      severity: "info",
    });
  }

  return {
    source: "deterministic",
    checked_at: (input.now ?? new Date()).toISOString(),
    risk: riskScore(flags),
    flags,
    metadata,
    stamp: "not_checked",
    perceptual_hash: input.perceptualHash ?? null,
    sha256: sha256Hex(input.bytes),
  };
}

/** A display helper shared by the student and faculty screens. */
export function riskTone(risk: number): "good" | "info" | "warn" | "bad" {
  if (risk >= 60) return "bad";
  if (risk >= 25) return "warn";
  if (risk > 0) return "info";
  return "good";
}

/** Read the report back from `documents.ai_extract`. */
export function reportFromExtract(
  extract: Record<string, unknown> | null | undefined,
): IntegrityReport | null {
  if (!extract) return null;
  const candidate = extract.integrity;
  if (!candidate || typeof candidate !== "object") return null;
  const report = candidate as Partial<IntegrityReport>;
  if (!Array.isArray(report.flags)) return null;
  return {
    source: "deterministic",
    checked_at: String(report.checked_at ?? ""),
    risk: Number(report.risk ?? 0),
    flags: report.flags as IntegrityFlag[],
    metadata:
      (report.metadata as DocumentMetadata | undefined) ??
      ({
        producer: null,
        creator: null,
        author: null,
        creationDate: null,
        modifiedDate: null,
        pages: null,
        encrypted: false,
        editingTool: null,
      } satisfies DocumentMetadata),
    stamp: "not_checked",
    perceptual_hash: (report.perceptual_hash as string | null) ?? null,
    sha256: String(report.sha256 ?? ""),
  };
}
