import { extractText, getDocumentProxy } from "unpdf";

export type ExtractedPage = {
  pageNumber: number;
  text: string;
  charCount: number;
  requiresOcr: boolean;
};

export type ExtractionResult =
  | { ok: true; pages: ExtractedPage[] }
  | { ok: false; reason: "corrupted" | "encrypted" | "empty" };

// Below this many characters, a page is treated as scanned/image-only
// rather than real extracted text — too little for the AI pipeline to read
// reliably, so it's flagged for the vision fallback instead (Étape 7 sends
// requiresOcr pages to Claude as images rather than as extracted text).
const MIN_TEXT_CHARS_PER_PAGE = 20;

function isPasswordError(error: unknown): boolean {
  const message = error instanceof Error ? `${error.name} ${error.message}` : String(error);
  return /password/i.test(message);
}

export async function extractPdfPages(bytes: Uint8Array): Promise<ExtractionResult> {
  let totalPages: number;
  let text: string[];
  try {
    const pdf = await getDocumentProxy(bytes);
    totalPages = pdf.numPages;
    if (totalPages === 0) return { ok: false, reason: "empty" };
    const extracted = await extractText(pdf, { mergePages: false });
    text = extracted.text;
  } catch (error) {
    if (isPasswordError(error)) return { ok: false, reason: "encrypted" };
    return { ok: false, reason: "corrupted" };
  }

  const pages: ExtractedPage[] = text.map((raw, index) => {
    const normalized = raw.replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();
    return {
      pageNumber: index + 1,
      text: normalized,
      charCount: normalized.length,
      requiresOcr: normalized.length < MIN_TEXT_CHARS_PER_PAGE,
    };
  });

  return { ok: true, pages };
}
