import mammoth from "mammoth";
import type { ExtractionResult } from "@/lib/documents/extract";

const MIN_TEXT_CHARS = 20;

function isPasswordError(error: unknown): boolean {
  const message = error instanceof Error ? `${error.name} ${error.message}` : String(error);
  return /password|encrypted/i.test(message);
}

// A Word document has no real page concept once you have only its text (page
// breaks depend on the reader's layout engine, not the file itself) — it is
// stored as a single "page" covering the whole document.
export async function extractDocxText(bytes: Uint8Array): Promise<ExtractionResult> {
  let value: string;
  try {
    const result = await mammoth.extractRawText({ buffer: Buffer.from(bytes) });
    value = result.value;
  } catch (error) {
    if (isPasswordError(error)) return { ok: false, reason: "encrypted" };
    return { ok: false, reason: "corrupted" };
  }

  const normalized = value.replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();
  if (normalized.length === 0) return { ok: false, reason: "empty" };

  return {
    ok: true,
    pages: [
      {
        pageNumber: 1,
        text: normalized,
        charCount: normalized.length,
        requiresOcr: normalized.length < MIN_TEXT_CHARS,
      },
    ],
  };
}
