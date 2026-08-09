import "server-only";
import { createClient } from "@/lib/supabase/server";

// Short-lived on purpose: long enough to open a document once, short enough
// that a leaked link (browser history, a forwarded screenshot) stops working
// quickly. Never use a public bucket URL instead of this.
const SIGNED_URL_TTL_SECONDS = 60 * 5;

export async function getDocumentSignedUrl(storagePath: string): Promise<string | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.storage
    .from("documents")
    .createSignedUrl(storagePath, SIGNED_URL_TTL_SECONDS);
  if (error || !data) return null;
  return data.signedUrl;
}
