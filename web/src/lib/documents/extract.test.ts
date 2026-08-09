import { PDFDocument, StandardFonts } from "pdf-lib";
import { describe, expect, it, vi } from "vitest";
import { extractPdfPages } from "./extract";

async function buildTestPdf(pageTexts: (string | null)[]): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  for (const text of pageTexts) {
    const page = doc.addPage([595, 842]); // A4
    if (text !== null) {
      page.drawText(text, { x: 50, y: 780, size: 14, font });
    }
    // `null` pages are left blank — standing in for a scanned page with no
    // extractable text layer at all.
  }
  return doc.save();
}

describe("extractPdfPages", () => {
  it("extracts real text per page, in order", async () => {
    const bytes = await buildTestPdf([
      "Reglement de consultation - Article 4.2",
      "CCAP - Article 8.3 - Penalites de retard",
      "DPGF - Bordereau des prix",
    ]);

    const result = await extractPdfPages(bytes);
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.pages).toHaveLength(3);
    expect(result.pages[0].pageNumber).toBe(1);
    expect(result.pages[0].text).toContain("Article 4.2");
    expect(result.pages[1].text).toContain("Article 8.3");
    expect(result.pages[2].text).toContain("Bordereau des prix");
    for (const page of result.pages) {
      expect(page.requiresOcr).toBe(false);
      expect(page.charCount).toBeGreaterThan(0);
    }
  });

  it("flags a page with no extractable text as requiring OCR", async () => {
    const bytes = await buildTestPdf([
      "Une page normale avec beaucoup de texte lisible directement.",
      null,
    ]);

    const result = await extractPdfPages(bytes);
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.pages[0].requiresOcr).toBe(false);
    expect(result.pages[1].requiresOcr).toBe(true);
    expect(result.pages[1].charCount).toBe(0);
  });

  it("rejects a corrupted / non-PDF buffer instead of throwing", async () => {
    const garbage = new TextEncoder().encode("this is not a pdf file at all");
    const result = await extractPdfPages(garbage);
    expect(result).toEqual({ ok: false, reason: "corrupted" });
  });

  it("rejects a PDF with zero pages instead of crashing the pipeline", async () => {
    vi.resetModules();
    vi.doMock("unpdf", () => ({
      getDocumentProxy: () => ({ numPages: 0 }),
      extractText: () => {
        throw new Error("should not be called");
      },
    }));

    const { extractPdfPages: extractWithMockedUnpdf } = await import("./extract");
    const result = await extractWithMockedUnpdf(new TextEncoder().encode("%PDF-1.7 irrelevant"));
    expect(result).toEqual({ ok: false, reason: "empty" });

    vi.doUnmock("unpdf");
    vi.resetModules();
  });

  it("reports 'encrypted' (not 'corrupted') when the PDF library rejects a password-protected file", async () => {
    vi.resetModules();
    vi.doMock("unpdf", () => ({
      getDocumentProxy: () => {
        throw new Error("No password given (PasswordException)");
      },
      extractText: () => {
        throw new Error("should not be called");
      },
    }));

    const { extractPdfPages: extractWithMockedUnpdf } = await import("./extract");
    const result = await extractWithMockedUnpdf(new TextEncoder().encode("%PDF-1.7 irrelevant"));
    expect(result).toEqual({ ok: false, reason: "encrypted" });

    vi.doUnmock("unpdf");
    vi.resetModules();
  });
});
