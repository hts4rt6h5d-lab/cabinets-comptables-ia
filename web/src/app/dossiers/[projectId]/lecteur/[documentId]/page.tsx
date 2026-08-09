import Link from "next/link";
import { notFound } from "next/navigation";
import { getDocumentSignedUrl } from "@/lib/documents/signed-url";
import { requireUser } from "@/lib/dal";
import { createClient } from "@/lib/supabase/server";

// A genuine, real-time signed view of the source PDF, jumped to the exact
// cited page via the browser's native PDF viewer (`#page=N`). Highlighting
// the precise passage would need a text-layer PDF renderer (pdf.js) we
// haven't added yet — page-level navigation is the reliable part of "sourced
// reading" this ships today; see the Étape 8 report for that limitation.
export default async function DocumentReaderPage({
  params,
  searchParams,
}: PageProps<"/dossiers/[projectId]/lecteur/[documentId]">) {
  const { projectId, documentId } = await params;
  const { page: pageParam, back } = await searchParams;
  await requireUser();
  const supabase = await createClient();

  const { data: document } = await supabase
    .from("documents")
    .select("id, file_name, storage_path, mime_type, page_count")
    .eq("id", documentId)
    .eq("project_id", projectId)
    .single();
  if (!document) notFound();

  const totalPages = document.page_count ?? 1;
  const requestedPage = Number(Array.isArray(pageParam) ? pageParam[0] : pageParam);
  const page = Number.isFinite(requestedPage) ? Math.min(Math.max(1, requestedPage), totalPages) : 1;
  const backHref = (Array.isArray(back) ? back[0] : back) || `/dossiers/${projectId}/rapport`;

  const signedUrl = await getDocumentSignedUrl(document.storage_path);
  if (!signedUrl) {
    return (
      <div className="mx-auto w-full max-w-[560px] px-4 py-16 text-center">
        <p className="mb-6 text-sm text-crit">Ce document n&apos;a pas pu être ouvert. Réessayez.</p>
        <Link href={backHref} className="text-sm text-accent-300 hover:underline">
          Revenir au rapport
        </Link>
      </div>
    );
  }

  const isPdf = document.mime_type === "application/pdf";

  return (
    <div className="min-h-full bg-reader pb-8">
      <div className="sticky top-0 z-10 flex items-center gap-2.5 border-b border-line bg-header px-4 py-2.5">
        {isPdf ? (
          <>
            <Link
              href={`?page=${Math.max(1, page - 1)}&back=${encodeURIComponent(backHref)}`}
              aria-label="Page précédente"
              className="flex h-9 w-9 items-center justify-center rounded-md border border-line-strong text-neutral-300"
            >
              ‹
            </Link>
            <span className="text-[13px] text-neutral-500">
              Page {page} / {totalPages}
            </span>
            <Link
              href={`?page=${Math.min(totalPages, page + 1)}&back=${encodeURIComponent(backHref)}`}
              aria-label="Page suivante"
              className="flex h-9 w-9 items-center justify-center rounded-md border border-line-strong text-neutral-300"
            >
              ›
            </Link>
          </>
        ) : (
          <span className="text-[13px] text-neutral-500">{document.file_name}</span>
        )}
        <Link
          href={backHref}
          className="ml-auto inline-flex h-9.5 items-center rounded-md border border-accent px-3.5 font-heading text-[13px] font-medium text-accent-300"
        >
          Revenir au rapport
        </Link>
      </div>

      <div className="mx-auto max-w-[900px] px-4 py-4">
        {isPdf ? (
          <iframe
            title={document.file_name}
            src={`${signedUrl}#page=${page}`}
            className="h-[80vh] w-full rounded-md border border-line-strong bg-neutral-100"
          />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element -- a short-lived signed URL, not an optimizable static asset
          <img src={signedUrl} alt={document.file_name} className="w-full rounded-md border border-line-strong" />
        )}
      </div>
    </div>
  );
}
