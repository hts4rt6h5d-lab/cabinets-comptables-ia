import ExcelJS from "exceljs";
import type { ExtractionResult } from "@/lib/documents/extract";

function isPasswordError(error: unknown): boolean {
  const message = error instanceof Error ? `${error.name} ${error.message}` : String(error);
  return /password|encrypted/i.test(message);
}

// Spreadsheets have a real, meaningful page unit — the worksheet — so each
// sheet becomes one "page" (its tab name kept in the text itself, since the
// page_number column is a plain integer). Rows are rendered as
// comma-separated cell text, close enough to CSV for the model to read
// tabular data without needing real spreadsheet semantics.
export async function extractXlsxText(bytes: Uint8Array): Promise<ExtractionResult> {
  const workbook = new ExcelJS.Workbook();
  try {
    // exceljs's bundled type declarations predate @types/node's generic
    // Buffer<TArrayBuffer> — this is a type-only mismatch, Buffer.from()
    // produces a real Node Buffer that exceljs reads at runtime regardless.
    await workbook.xlsx.load(Buffer.from(bytes) as unknown as Parameters<typeof workbook.xlsx.load>[0]);
  } catch (error) {
    if (isPasswordError(error)) return { ok: false, reason: "encrypted" };
    return { ok: false, reason: "corrupted" };
  }

  if (workbook.worksheets.length === 0) return { ok: false, reason: "empty" };

  let hasAnyContent = false;
  const pages = workbook.worksheets.map((worksheet, index) => {
    const lines: string[] = [`[Feuille : ${worksheet.name}]`];
    worksheet.eachRow({ includeEmpty: false }, (row) => {
      const cells: string[] = [];
      row.eachCell({ includeEmpty: false }, (cell) => {
        cells.push(cell.text.trim());
      });
      if (cells.length > 0) {
        lines.push(cells.join(", "));
        hasAnyContent = true;
      }
    });
    const text = lines.join("\n").trim();
    return {
      pageNumber: index + 1,
      text,
      charCount: text.length,
      requiresOcr: false,
    };
  });

  if (!hasAnyContent) return { ok: false, reason: "empty" };

  return { ok: true, pages };
}
