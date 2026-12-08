import { describe, expect, it } from "vitest";
import {
  contentTypeError,
  safeFileName,
  sniffMime,
  uploadKind,
  validateUpload,
} from "@/lib/uploads";

const pdf = new Uint8Array(Buffer.from("%PDF-1.7\n...", "latin1"));
const png = new Uint8Array([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x01,
]);
const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
const html = new Uint8Array(Buffer.from("<html><script>alert(1)</script>", "latin1"));

describe("upload validation", () => {
  it("accepts only PDF, JPEG and PNG by type or extension", () => {
    expect(uploadKind("application/pdf", "a.pdf")).toBe("pdf");
    expect(uploadKind("image/png", "a.png")).toBe("image");
    expect(uploadKind("image/jpeg", "a.jpg")).toBe("image");
    expect(uploadKind("", "a.jpeg")).toBe("image");
    expect(uploadKind("text/html", "a.html")).toBeNull();
    expect(uploadKind("application/zip", "a.exe")).toBeNull();
  });

  it("rejects an empty file and a file over 10 MB", () => {
    expect(
      validateUpload({ mimeType: "application/pdf", fileName: "a.pdf", size: 0 }),
    ).toMatch(/empty/i);
    expect(
      validateUpload({
        mimeType: "application/pdf",
        fileName: "a.pdf",
        size: 10 * 1024 * 1024 + 1,
      }),
    ).toMatch(/10 MB/);
    expect(
      validateUpload({
        mimeType: "application/pdf",
        fileName: "a.pdf",
        size: 500_000,
      }),
    ).toBeNull();
  });

  it("reads the real file signature", () => {
    expect(sniffMime(pdf)).toBe("application/pdf");
    expect(sniffMime(png)).toBe("image/png");
    expect(sniffMime(jpeg)).toBe("image/jpeg");
    expect(sniffMime(html)).toBeNull();
  });

  it("catches a renamed HTML file and a mismatched declaration", () => {
    expect(contentTypeError("image/png", "scan.png", html)).toMatch(
      /not a PDF, JPEG or PNG/i,
    );
    expect(contentTypeError("image/png", "scan.png", pdf)).toMatch(
      /says image but its content is a PDF/i,
    );
    expect(contentTypeError("application/pdf", "scan.pdf", jpeg)).toMatch(
      /says PDF but its content is not a PDF/i,
    );
    expect(contentTypeError("application/pdf", "scan.pdf", pdf)).toBeNull();
  });

  it("sanitises a name without dropping the extension", () => {
    expect(safeFileName("../../etc/passwd")).toBe("passwd");
    expect(safeFileName('My "medical" scan.pdf')).toBe("My-medical-scan.pdf");
    expect(safeFileName("证件 扫描.png")).toBe("png");
    expect(safeFileName("")).toBe("document");
  });
});
