export interface SourceRef {
  source_document_id: string | null;
  source_page: number | null;
  source_section?: string | null;
}

// The brief's non-negotiable rule: never fabricate a page number or a
// source. A citation is only shown/clickable when the document id AND the
// page number are both present — anything less renders as plain,
// non-clickable text instead of inventing a link that could point nowhere.
export function isCitable(ref: SourceRef): ref is SourceRef & { source_document_id: string; source_page: number } {
  return ref.source_document_id !== null && ref.source_page !== null;
}

export function formatSourceLabel(
  ref: SourceRef,
  fileNameById: Map<string, string>,
): string {
  if (!ref.source_document_id) return "Source non précisée";
  const fileName = fileNameById.get(ref.source_document_id) ?? "Document";
  if (ref.source_page === null) return fileName;
  const section = ref.source_section ? ` · ${ref.source_section}` : "";
  return `${fileName} — page ${ref.source_page}${section}`;
}
