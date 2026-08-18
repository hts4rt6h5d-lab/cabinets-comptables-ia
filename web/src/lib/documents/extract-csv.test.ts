import { describe, expect, it } from "vitest";
import { extractCsvText } from "./extract-csv";

describe("extractCsvText", () => {
  it("returns the CSV content as a single page", () => {
    const bytes = new TextEncoder().encode("Poste,Prix\nIsolation,12000\nMenuiseries,45000\n");
    const result = extractCsvText(bytes);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.pages).toHaveLength(1);
    expect(result.pages[0].text).toContain("Isolation,12000");
    expect(result.pages[0].requiresOcr).toBe(false);
  });

  it("rejects an empty file as empty", () => {
    const result = extractCsvText(new TextEncoder().encode("   \n  "));
    expect(result).toEqual({ ok: false, reason: "empty" });
  });

  it("rejects bytes that are not valid UTF-8 text instead of throwing", () => {
    const invalidUtf8 = new Uint8Array([0xff, 0xfe, 0x00, 0xff, 0xff, 0xfe]);
    const result = extractCsvText(invalidUtf8);
    expect(result).toEqual({ ok: false, reason: "corrupted" });
  });
});
