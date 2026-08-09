import { describe, expect, it } from "vitest";
import { formatSourceLabel, isCitable } from "./source";

describe("isCitable", () => {
  it("is citable when both a document id and a page are present", () => {
    expect(isCitable({ source_document_id: "doc-1", source_page: 4 })).toBe(true);
  });

  it("is not citable without a page — never link to a fabricated page number", () => {
    expect(isCitable({ source_document_id: "doc-1", source_page: null })).toBe(false);
  });

  it("is not citable without a document id", () => {
    expect(isCitable({ source_document_id: null, source_page: 4 })).toBe(false);
  });
});

describe("formatSourceLabel", () => {
  const fileNameById = new Map([["doc-1", "CCTP.pdf"]]);

  it("formats a full citation with the section when available", () => {
    const label = formatSourceLabel(
      { source_document_id: "doc-1", source_page: 12, source_section: "Article 4.2" },
      fileNameById,
    );
    expect(label).toBe("CCTP.pdf — page 12 · Article 4.2");
  });

  it("omits the section when absent", () => {
    const label = formatSourceLabel({ source_document_id: "doc-1", source_page: 12 }, fileNameById);
    expect(label).toBe("CCTP.pdf — page 12");
  });

  it("falls back to a neutral label when there is no source document at all", () => {
    const label = formatSourceLabel({ source_document_id: null, source_page: null }, fileNameById);
    expect(label).toBe("Source non précisée");
  });
});
