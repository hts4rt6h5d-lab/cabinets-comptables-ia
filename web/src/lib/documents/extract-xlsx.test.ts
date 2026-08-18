import ExcelJS from "exceljs";
import { describe, expect, it } from "vitest";
import { extractXlsxText } from "./extract-xlsx";

async function buildTestXlsx(sheets: Record<string, unknown[][]>): Promise<Uint8Array> {
  const workbook = new ExcelJS.Workbook();
  for (const [name, rows] of Object.entries(sheets)) {
    const sheet = workbook.addWorksheet(name);
    rows.forEach((row) => sheet.addRow(row));
  }
  const buffer = await workbook.xlsx.writeBuffer();
  return new Uint8Array(buffer);
}

describe("extractXlsxText", () => {
  it("extracts one page per worksheet, in order, with real cell values", async () => {
    const bytes = await buildTestXlsx({
      DPGF: [
        ["Poste", "Prix"],
        ["Isolation", "12000"],
      ],
      Recap: [["Total", "312000"]],
    });

    const result = await extractXlsxText(bytes);
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.pages).toHaveLength(2);
    expect(result.pages[0].pageNumber).toBe(1);
    expect(result.pages[0].text).toContain("DPGF");
    expect(result.pages[0].text).toContain("Isolation, 12000");
    expect(result.pages[1].text).toContain("Recap");
    expect(result.pages[1].text).toContain("Total, 312000");
    for (const page of result.pages) expect(page.requiresOcr).toBe(false);
  });

  it("rejects a corrupted / non-xlsx buffer instead of throwing", async () => {
    const garbage = new TextEncoder().encode("this is not an xlsx file at all");
    const result = await extractXlsxText(garbage);
    expect(result).toEqual({ ok: false, reason: "corrupted" });
  });

  it("rejects a workbook with only empty sheets as empty", async () => {
    const bytes = await buildTestXlsx({ Feuille1: [] });
    const result = await extractXlsxText(bytes);
    expect(result).toEqual({ ok: false, reason: "empty" });
  });
});
