import "server-only";
import { extractPdfPages, type ExtractionResult } from "@/lib/documents/extract";
import { extractCsvText } from "@/lib/documents/extract-csv";
import { extractDocxText } from "@/lib/documents/extract-docx";
import { extractXlsxText } from "@/lib/documents/extract-xlsx";
import { createClient } from "@/lib/supabase/server";

const DOCX_MIME = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
const XLSX_MIME = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

async function extractByMimeType(mimeType: string, bytes: Uint8Array): Promise<ExtractionResult> {
  if (mimeType === "application/pdf") return extractPdfPages(bytes);
  if (mimeType === DOCX_MIME) return extractDocxText(bytes);
  if (mimeType === XLSX_MIME) return extractXlsxText(bytes);
  if (mimeType === "text/csv") return extractCsvText(bytes);
  // image/jpeg, image/png: a photograph has no text layer by definition —
  // it goes straight to the vision fallback (Étape 7 has no OCR pipeline
  // wired up yet, see the pipeline's own known limitations).
  return { ok: true, pages: [{ pageNumber: 1, text: "", charCount: 0, requiresOcr: true }] };
}

// Runs synchronously within the upload request for now — acceptable for the
// document sizes exercised so far. Étape 7 replaces this with a proper
// background job (the brief's uploaded → queued → processing → extracting →
// ... status machine) so a 100-page dossier doesn't risk a serverless
// function timeout.
export async function runExtraction(documentId: string): Promise<void> {
  const supabase = await createClient();

  const { data: document } = await supabase
    .from("documents")
    .select("id, organization_id, storage_path, mime_type")
    .eq("id", documentId)
    .single();
  if (!document) return;

  await supabase.from("documents").update({ status: "extracting" }).eq("id", documentId);

  const { data: file, error: downloadError } = await supabase.storage
    .from("documents")
    .download(document.storage_path);
  if (downloadError || !file) {
    await supabase
      .from("documents")
      .update({ status: "failed", error_message: "download_failed" })
      .eq("id", documentId);
    return;
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const result = await extractByMimeType(document.mime_type, bytes);

  if (!result.ok) {
    await supabase
      .from("documents")
      .update({ status: "failed", error_message: result.reason })
      .eq("id", documentId);
    return;
  }

  const { error: insertError } = await supabase.from("document_pages").insert(
    result.pages.map((page) => ({
      organization_id: document.organization_id,
      document_id: document.id,
      page_number: page.pageNumber,
      raw_text: page.text,
      char_count: page.charCount,
      requires_ocr: page.requiresOcr,
    })),
  );
  if (insertError) {
    await supabase
      .from("documents")
      .update({ status: "failed", error_message: "storage_failed" })
      .eq("id", documentId);
    return;
  }

  const anyPageNeedsOcr = result.pages.some((page) => page.requiresOcr);
  await supabase
    .from("documents")
    .update({
      status: anyPageNeedsOcr ? "ocr_required" : "extracted",
      page_count: result.pages.length,
    })
    .eq("id", documentId);
}
