const MAX_FILENAME_LENGTH = 180;

// Storage keys only tolerate a safe character set; anything else (accents,
// spaces, unicode) becomes '_' rather than being rejected outright, so a
// French filename like "Règlement de consultation.pdf" still uploads.
export function sanitizeFileName(name: string): string {
  const safe = name.replace(/[^a-zA-Z0-9._-]/g, "_");
  return safe.slice(-MAX_FILENAME_LENGTH);
}

// "<organization_id>/<project_id>/<document_id>_<filename>" — the tenant id
// leads the path so the storage RLS policy (storage.foldername(name))[1]
// can check it directly; the document id guarantees uniqueness even if the
// same filename is uploaded twice.
export function buildStoragePath(params: {
  organizationId: string;
  projectId: string;
  documentId: string;
  fileName: string;
}): string {
  return `${params.organizationId}/${params.projectId}/${params.documentId}_${sanitizeFileName(params.fileName)}`;
}
