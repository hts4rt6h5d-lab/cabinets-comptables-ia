import type { ExtractionResult } from "@/lib/documents/extract";

// A CSV file already is text — no parsing library needed, the model reads
// the raw rows directly (it handles delimiters and quoting on its own, the
// same way it would read a table pasted into a chat).
export function extractCsvText(bytes: Uint8Array): ExtractionResult {
  let text: string;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return { ok: false, reason: "corrupted" };
  }

  const normalized = text.replace(/\r\n/g, "\n").trim();
  if (normalized.length === 0) return { ok: false, reason: "empty" };

  return {
    ok: true,
    pages: [{ pageNumber: 1, text: normalized, charCount: normalized.length, requiresOcr: false }],
  };
}
