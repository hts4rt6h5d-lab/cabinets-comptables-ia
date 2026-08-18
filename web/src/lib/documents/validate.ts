export const MAX_FILE_SIZE_BYTES = 200 * 1024 * 1024; // 200 Mo — matches the "fichier trop volumineux" threshold in the brief.

export const ALLOWED_MIME_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "text/csv",
] as const;

export type AllowedMimeType = (typeof ALLOWED_MIME_TYPES)[number];

export type FileValidationError =
  | "empty_file"
  | "file_too_large"
  | "unsupported_type"
  | "extension_mismatch"
  | "corrupted_file";

export type FileValidationResult =
  | { ok: true }
  | { ok: false; error: FileValidationError };

const EXTENSIONS_BY_MIME: Record<AllowedMimeType, readonly string[]> = {
  "application/pdf": ["pdf"],
  "image/jpeg": ["jpg", "jpeg"],
  "image/png": ["png"],
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": ["docx"],
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": ["xlsx"],
  "text/csv": ["csv"],
};

function startsWithBytes(buf: Uint8Array, prefix: readonly number[]): boolean {
  if (buf.length < prefix.length) return false;
  return prefix.every((b, i) => buf[i] === b);
}

function startsWithAscii(buf: Uint8Array, text: string): boolean {
  return startsWithBytes(
    buf,
    Array.from(text).map((c) => c.charCodeAt(0)),
  );
}

// A CSV file is plain text — there is no binary signature to check. The
// only thing worth rejecting here is an obviously binary file wearing a
// ".csv" extension: a null byte never appears in real text.
function looksLikeText(bytes: Uint8Array): boolean {
  return !bytes.subarray(0, 32).includes(0);
}

// Sniffs the actual file header rather than trusting the browser-supplied
// MIME type — a renamed .exe with a .pdf extension and a spoofed
// "application/pdf" content-type must still be rejected. DOCX and XLSX are
// both OOXML — a zip archive — so they share the same signature here; true
// disambiguation only happens when the real parser (mammoth / exceljs)
// opens the archive at extraction time and either finds what it expects or
// reports the document as corrupted.
const MAGIC_BYTES: Record<AllowedMimeType, (bytes: Uint8Array) => boolean> = {
  "application/pdf": (b) => startsWithAscii(b, "%PDF-"),
  "image/jpeg": (b) => startsWithBytes(b, [0xff, 0xd8, 0xff]),
  "image/png": (b) =>
    startsWithBytes(b, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": (b) =>
    startsWithBytes(b, [0x50, 0x4b, 0x03, 0x04]),
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": (b) =>
    startsWithBytes(b, [0x50, 0x4b, 0x03, 0x04]),
  "text/csv": looksLikeText,
};

function isAllowedMimeType(value: string): value is AllowedMimeType {
  return (ALLOWED_MIME_TYPES as readonly string[]).includes(value);
}

export function validateFile(params: {
  name: string;
  mimeType: string;
  size: number;
  headerBytes: Uint8Array;
}): FileValidationResult {
  if (params.size <= 0) return { ok: false, error: "empty_file" };
  if (params.size > MAX_FILE_SIZE_BYTES) return { ok: false, error: "file_too_large" };
  if (!isAllowedMimeType(params.mimeType)) return { ok: false, error: "unsupported_type" };

  const extension = params.name.split(".").pop()?.toLowerCase() ?? "";
  if (!EXTENSIONS_BY_MIME[params.mimeType].includes(extension)) {
    return { ok: false, error: "extension_mismatch" };
  }
  if (!MAGIC_BYTES[params.mimeType](params.headerBytes)) {
    return { ok: false, error: "corrupted_file" };
  }
  return { ok: true };
}

// Plain-language messages — never surface a MIME type or byte offset to the user.
export function describeValidationError(error: FileValidationError): string {
  switch (error) {
    case "empty_file":
      return "Ce fichier est vide.";
    case "file_too_large":
      return "Ce fichier dépasse 200 Mo. Nous pouvons l'analyser en plusieurs parties — contactez-nous si besoin.";
    case "unsupported_type":
      return "Formats acceptés : PDF, Word (.docx), Excel (.xlsx), CSV, JPG et PNG.";
    case "extension_mismatch":
      return "L'extension du fichier ne correspond pas à son contenu réel.";
    case "corrupted_file":
      return "Ce fichier semble corrompu ou n'est pas un vrai document de ce type.";
  }
}
