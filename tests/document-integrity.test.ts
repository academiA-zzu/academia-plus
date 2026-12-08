import { describe, expect, it } from "vitest";
import {
  assessDocument,
  extractPdfMetadata,
  hashDistance,
  parsePdfDate,
  reportFromExtract,
  sha256Hex,
} from "@/lib/document-integrity";

function pdf(extra: string) {
  return new Uint8Array(
    Buffer.from(
      `%PDF-1.7\n1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n${extra}\ntrailer\n<< /Root 1 0 R >>\n%%EOF\n`,
      "latin1",
    ),
  );
}

const plain = pdf(
  "<< /Producer (Scanner Pro 7.2) /CreationDate (D:20261201120000Z) /ModDate (D:20261201120000Z) >>",
);

const photoshopped = pdf(
  "<< /Producer (Adobe Photoshop 25.0) /Creator (Adobe Photoshop) /CreationDate (D:20260101120000Z) >>",
);

describe("PDF metadata", () => {
  it("reads the producer and creation date", () => {
    const metadata = extractPdfMetadata(plain);
    expect(metadata.producer).toBe("Scanner Pro 7.2");
    expect(metadata.creationDate).toBe("2026-12-01T12:00:00.000Z");
    expect(metadata.editingTool).toBeNull();
  });

  it("parses the PDF D: date format", () => {
    expect(parsePdfDate("D:20261201120000+08'00'")).toBe(
      "2026-12-01T12:00:00.000Z",
    );
    expect(parsePdfDate("not a date")).toBeNull();
  });

  it("flags an editor in the producer tag", () => {
    const metadata = extractPdfMetadata(photoshopped);
    expect(metadata.editingTool).toMatch(/photoshop/i);
  });
});

describe("deterministic integrity checks", () => {
  it("keeps a clean scanned PDF at zero risk", () => {
    const report = assessDocument({
      bytes: plain,
      mimeType: "application/pdf",
      fileName: "medical-certificate.pdf",
      leaveFrom: "2026-12-01",
      leaveTo: "2026-12-03",
      now: new Date("2026-12-02T00:00:00Z"),
    });
    expect(report.risk).toBe(0);
    expect(report.flags).toHaveLength(0);
    expect(report.stamp).toBe("not_checked");
  });

  it("flags an edited PDF and a date outside the leave range", () => {
    const report = assessDocument({
      bytes: photoshopped,
      mimeType: "application/pdf",
      fileName: "certificate.pdf",
      leaveFrom: "2026-12-01",
      leaveTo: "2026-12-03",
    });
    expect(report.flags.map((flag) => flag.code)).toContain("edited_metadata");
    expect(report.flags.map((flag) => flag.code)).toContain(
      "date_outside_range",
    );
    expect(report.risk).toBeGreaterThanOrEqual(25);
  });

  it("flags a reused file by its SHA-256 count", () => {
    const report = assessDocument({
      bytes: plain,
      mimeType: "application/pdf",
      fileName: "certificate.pdf",
      duplicateCount: 2,
    });
    const duplicate = report.flags.find(
      (flag) => flag.code === "duplicate_file",
    );
    expect(duplicate?.severity).toBe("high");
    expect(report.risk).toBeGreaterThanOrEqual(45);
  });

  it("compares perceptual hashes with a Hamming distance", () => {
    expect(hashDistance("0000000000000000", "0000000000000000")).toBe(0);
    expect(hashDistance("0000000000000000", "0000000000000001")).toBe(1);
    expect(hashDistance("ffffffffffffffff", "0000000000000000")).toBe(64);
    expect(hashDistance("nonsense", "0000")).toBeNull();
  });

  it("returns the same SHA-256 for the same bytes", () => {
    expect(sha256Hex(plain)).toBe(sha256Hex(plain));
    expect(sha256Hex(plain)).toHaveLength(64);
    expect(sha256Hex(plain)).not.toBe(sha256Hex(photoshopped));
  });

  it("reads the report back from documents.ai_extract", () => {
    const report = assessDocument({
      bytes: plain,
      mimeType: "application/pdf",
      fileName: "certificate.pdf",
      duplicateCount: 1,
    });
    const stored = { integrity: report };
    const restored = reportFromExtract(stored);
    expect(restored?.risk).toBe(report.risk);
    expect(restored?.flags[0].code).toBe("duplicate_file");
  });
});
