import { describe, expect, it } from "vitest";
import { MAX_FILE_SIZE_BYTES, validateFile } from "./validate";

const PDF_HEADER = new TextEncoder().encode("%PDF-1.7\n%âãÏÓ");
const JPEG_HEADER = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
const PNG_HEADER = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const ZIP_HEADER = new Uint8Array([0x50, 0x4b, 0x03, 0x04, 0x14, 0x00]);
const GARBAGE_HEADER = new TextEncoder().encode("not a real document at all");
const DOCX_MIME = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
const XLSX_MIME = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

describe("validateFile", () => {
  it("accepts a well-formed PDF", () => {
    const result = validateFile({
      name: "CCTP.pdf",
      mimeType: "application/pdf",
      size: 1024,
      headerBytes: PDF_HEADER,
    });
    expect(result).toEqual({ ok: true });
  });

  it("accepts a well-formed JPEG scan", () => {
    const result = validateFile({
      name: "scan.jpg",
      mimeType: "image/jpeg",
      size: 1024,
      headerBytes: JPEG_HEADER,
    });
    expect(result).toEqual({ ok: true });
  });

  it("accepts a well-formed PNG scan", () => {
    const result = validateFile({
      name: "scan.png",
      mimeType: "image/png",
      size: 1024,
      headerBytes: PNG_HEADER,
    });
    expect(result).toEqual({ ok: true });
  });

  it("rejects an empty file", () => {
    const result = validateFile({
      name: "CCTP.pdf",
      mimeType: "application/pdf",
      size: 0,
      headerBytes: PDF_HEADER,
    });
    expect(result).toEqual({ ok: false, error: "empty_file" });
  });

  it("rejects a file over the 200 Mo limit", () => {
    const result = validateFile({
      name: "CCTP.pdf",
      mimeType: "application/pdf",
      size: MAX_FILE_SIZE_BYTES + 1,
      headerBytes: PDF_HEADER,
    });
    expect(result).toEqual({ ok: false, error: "file_too_large" });
  });

  it("rejects an unsupported MIME type", () => {
    const result = validateFile({
      name: "malware.exe",
      mimeType: "application/x-msdownload",
      size: 1024,
      headerBytes: GARBAGE_HEADER,
    });
    expect(result).toEqual({ ok: false, error: "unsupported_type" });
  });

  it("rejects a mismatched extension even with a valid MIME type", () => {
    const result = validateFile({
      name: "CCTP.docx",
      mimeType: "application/pdf",
      size: 1024,
      headerBytes: PDF_HEADER,
    });
    expect(result).toEqual({ ok: false, error: "extension_mismatch" });
  });

  it("rejects a .pdf whose content isn't actually a PDF (spoofed type + extension)", () => {
    const result = validateFile({
      name: "malware.pdf",
      mimeType: "application/pdf",
      size: 1024,
      headerBytes: GARBAGE_HEADER,
    });
    expect(result).toEqual({ ok: false, error: "corrupted_file" });
  });

  it("rejects a truncated file shorter than the magic-byte prefix", () => {
    const result = validateFile({
      name: "CCTP.pdf",
      mimeType: "application/pdf",
      size: 2,
      headerBytes: new Uint8Array([0x25, 0x50]),
    });
    expect(result).toEqual({ ok: false, error: "corrupted_file" });
  });

  it("accepts a well-formed Word document", () => {
    const result = validateFile({ name: "CCTP.docx", mimeType: DOCX_MIME, size: 1024, headerBytes: ZIP_HEADER });
    expect(result).toEqual({ ok: true });
  });

  it("accepts a well-formed Excel spreadsheet", () => {
    const result = validateFile({ name: "DPGF.xlsx", mimeType: XLSX_MIME, size: 1024, headerBytes: ZIP_HEADER });
    expect(result).toEqual({ ok: true });
  });

  it("accepts a well-formed CSV file", () => {
    const result = validateFile({
      name: "bordereau.csv",
      mimeType: "text/csv",
      size: 1024,
      headerBytes: new TextEncoder().encode("Poste,Prix\n"),
    });
    expect(result).toEqual({ ok: true });
  });

  it("rejects a CSV upload whose content is actually binary", () => {
    const result = validateFile({
      name: "malware.csv",
      mimeType: "text/csv",
      size: 1024,
      headerBytes: new Uint8Array([0x00, 0x01, 0x02, 0x03]),
    });
    expect(result).toEqual({ ok: false, error: "corrupted_file" });
  });
});
