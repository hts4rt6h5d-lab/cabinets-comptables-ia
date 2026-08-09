import "server-only";
import { extractPdfPages } from "@/lib/documents/extract";
import { createClient } from "@/lib/supabase/server";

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

  // A photographed scan (JPG/PNG) has no text layer by definition: it's a
  // single page that goes straight to the vision fallback in Étape 7,
  // skipping PDF text extraction entirely.
  if (document.mime_type !== "application/pdf") {
    await supabase.from("document_pages").insert({
      organization_id: document.organization_id,
      document_id: document.id,
      page_number: 1,
      raw_text: "",
      char_count: 0,
      requires_ocr: true,
    });
    await supabase
      .from("documents")
      .update({ status: "ocr_required", page_count: 1 })
      .eq("id", documentId);
    return;
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const result = await extractPdfPages(bytes);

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
