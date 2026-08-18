import JSZip from "jszip";
import { describe, expect, it } from "vitest";
import { extractDocxText } from "./extract-docx";

// Hand-builds the minimal valid OOXML WordprocessingML package mammoth
// needs — real, not a fake string, so this exercises the actual zip/XML
// parsing path a real Word export would go through.
async function buildTestDocx(paragraphs: string[]): Promise<Uint8Array> {
  const zip = new JSZip();
  zip.file(
    "[Content_Types].xml",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>`,
  );
  zip.file(
    "_rels/.rels",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`,
  );
  const body = paragraphs.map((p) => `<w:p><w:r><w:t>${p}</w:t></w:r></w:p>`).join("");
  zip.file(
    "word/document.xml",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>${body}<w:sectPr/></w:body>
</w:document>`,
  );
  return zip.generateAsync({ type: "uint8array" });
}

describe("extractDocxText", () => {
  it("extracts real text from a valid docx as a single page", async () => {
    const bytes = await buildTestDocx(["CCTP - Article 4.2 - Isolation thermique", "Deuxieme paragraphe."]);
    const result = await extractDocxText(bytes);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.pages).toHaveLength(1);
    expect(result.pages[0].pageNumber).toBe(1);
    expect(result.pages[0].text).toContain("Isolation thermique");
    expect(result.pages[0].text).toContain("Deuxieme paragraphe");
    expect(result.pages[0].requiresOcr).toBe(false);
  });

  it("rejects a corrupted / non-docx buffer instead of throwing", async () => {
    const garbage = new TextEncoder().encode("this is not a docx file at all");
    const result = await extractDocxText(garbage);
    expect(result).toEqual({ ok: false, reason: "corrupted" });
  });

  it("rejects a docx with no real text as empty", async () => {
    const bytes = await buildTestDocx([]);
    const result = await extractDocxText(bytes);
    expect(result).toEqual({ ok: false, reason: "empty" });
  });
});
