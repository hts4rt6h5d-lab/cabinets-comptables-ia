// SHA-256 of the file's actual bytes — used to detect a duplicate upload
// (same file submitted twice, whether by a double-click or a resubmission)
// independently of the filename, which a user could change.
export async function computeChecksum(bytes: Uint8Array): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", bytes as BufferSource);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}
