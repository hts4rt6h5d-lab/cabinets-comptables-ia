import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";

// Hard safety cap on how much text a single prompt call may receive. Well
// beyond the realistic demo scale (a handful of documents, dozens of pages
// each), but stops an unusually large dossier from silently blowing through
// context limits or cost — the brief explicitly forbids sending "uncontrolled
// quantities of text" in one prompt. ~4 chars/token, leaving generous room
// under Opus 5's 1M-token context for the system prompt, schema and output.
export const MAX_CORPUS_CHARS = 600_000;

export interface CorpusDocument {
  id: string;
  fileName: string;
}

export interface Corpus {
  /** Consolidated text, pages delimited by "=== <file> — page <n> ===" markers. */
  text: string;
  /** Documents actually included (i.e. with extracted text), for building source_document → id lookups. */
  documents: CorpusDocument[];
  /** Number of individual pages actually included in `text`. */
  pageCount: number;
  /** True if some pages were dropped to respect MAX_CORPUS_CHARS. */
  truncated: boolean;
}

// Builds one consolidated corpus for every document of a project whose text
// extraction succeeded. Pages that still require OCR (no text layer) are
// skipped for now — Étape 7 has no vision fallback yet, so they are simply
// absent from the corpus rather than analyzed with empty text.
export async function buildProjectCorpus(
  supabase: SupabaseClient<Database>,
  projectId: string,
): Promise<Corpus> {
  const { data: documents } = await supabase
    .from("documents")
    .select("id, file_name")
    .eq("project_id", projectId)
    .in("status", ["extracted", "ocr_required"])
    .order("created_at", { ascending: true });

  if (!documents || documents.length === 0) {
    return { text: "", documents: [], pageCount: 0, truncated: false };
  }

  const documentIds = documents.map((doc) => doc.id);
  const { data: pages } = await supabase
    .from("document_pages")
    .select("document_id, page_number, raw_text, requires_ocr")
    .in("document_id", documentIds)
    .order("page_number", { ascending: true });

  if (!pages) {
    return { text: "", documents: [], pageCount: 0, truncated: false };
  }

  const fileNameById = new Map(documents.map((doc) => [doc.id, doc.file_name]));
  const documentsIncluded = new Set<string>();

  let text = "";
  let pageCount = 0;
  let truncated = false;
  for (const page of pages) {
    if (page.requires_ocr || !page.raw_text.trim()) continue;
    const fileName = fileNameById.get(page.document_id) ?? "document";
    const block = `=== ${fileName} — page ${page.page_number} ===\n${page.raw_text}\n\n`;
    if (text.length + block.length > MAX_CORPUS_CHARS) {
      truncated = true;
      break;
    }
    text += block;
    pageCount += 1;
    documentsIncluded.add(page.document_id);
  }

  return {
    text,
    documents: documents
      .filter((doc) => documentsIncluded.has(doc.id))
      .map((doc) => ({ id: doc.id, fileName: doc.file_name })),
    pageCount,
    truncated,
  };
}
