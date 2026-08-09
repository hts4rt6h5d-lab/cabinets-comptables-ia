import Link from "next/link";
import { notFound } from "next/navigation";
import { AnalysisTrigger } from "@/components/documents/AnalysisTrigger";
import { DeleteDocumentButton } from "@/components/documents/DeleteDocumentButton";
import { DeleteProjectButton } from "@/components/documents/DeleteProjectButton";
import { DocumentUploadForm } from "@/components/documents/DocumentUploadForm";
import { requireUser } from "@/lib/dal";
import { createClient } from "@/lib/supabase/server";

const REPORT_COUNT_STATUSES = new Set(["completed", "partial_failure"]);

// Raises the Server Action timeout on this page above Next's default 15s —
// startAnalysis's after() background work (9 concurrent Claude calls) runs
// for up to this long. On Vercel, the plan's own ceiling still applies
// (Hobby caps functions at 60s regardless of this value; Pro/Fluid Compute
// allow more) — see the Étape 11 deployment notes.
export const maxDuration = 300;

function formatSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} Mo`;
}

const STATUS_LABELS: Record<string, string> = {
  uploaded: "Reçu",
  validated: "Reçu",
  extracting: "Extraction en cours…",
  extracted: "Texte extrait",
  ocr_required: "Reconnaissance visuelle nécessaire",
  failed: "Échec de l'extraction",
};

export default async function ProjectPage({
  params,
}: PageProps<"/dossiers/[projectId]">) {
  const { projectId } = await params;
  await requireUser();
  const supabase = await createClient();

  const { data: project } = await supabase
    .from("projects")
    .select("id, name, client_name, status")
    .eq("id", projectId)
    .single();
  if (!project) notFound();

  const { data: documents } = await supabase
    .from("documents")
    .select("id, file_name, byte_size, mime_type, status, page_count, created_at")
    .eq("project_id", projectId)
    .order("created_at", { ascending: false });

  const { data: latestAnalysis } = await supabase
    .from("analyses")
    .select("status")
    .eq("project_id", projectId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  const showReportCounts = latestAnalysis ? REPORT_COUNT_STATUSES.has(latestAnalysis.status) : false;
  const [alerts, deadlines, requirements, checklist, financial, scoring] = showReportCounts
    ? await Promise.all([
        supabase.from("alerts").select("id", { count: "exact", head: true }).eq("project_id", projectId),
        supabase.from("deadlines").select("id", { count: "exact", head: true }).eq("project_id", projectId),
        supabase.from("requirements").select("id", { count: "exact", head: true }).eq("project_id", projectId),
        supabase.from("checklist_items").select("id", { count: "exact", head: true }).eq("project_id", projectId),
        supabase.from("financial_items").select("id", { count: "exact", head: true }).eq("project_id", projectId),
        supabase.from("scoring_criteria").select("id", { count: "exact", head: true }).eq("project_id", projectId),
      ])
    : [];

  const reportCounts = showReportCounts
    ? [
        { label: "Alertes", count: alerts?.count ?? 0, tab: "alertes" },
        { label: "Échéances", count: deadlines?.count ?? 0, tab: "dates" },
        { label: "Exigences", count: requirements?.count ?? 0, tab: "exigences" },
        { label: "Checklist", count: checklist?.count ?? 0, tab: "checklist" },
        { label: "Données financières", count: financial?.count ?? 0, tab: "finance" },
        { label: "Critères de notation", count: scoring?.count ?? 0, tab: "notation" },
      ]
    : [];

  return (
    <div className="mx-auto w-full max-w-[720px] px-4 py-6">
      <div className="mb-1 text-xs tracking-[0.08em] text-neutral-600 uppercase">
        {project.client_name || "Sans client renseigné"}
      </div>
      <h2 className="mb-6 text-[24px]">{project.name}</h2>

      <DocumentUploadForm projectId={project.id} />

      {(documents ?? []).length > 0 ? (
        <>
          <AnalysisTrigger projectId={project.id} currentStatus={latestAnalysis?.status ?? null} />
          <Link
            href={`/dossiers/${project.id}/assistant`}
            className="mt-2.5 flex h-11 w-full items-center justify-center rounded-md border border-line-strong font-heading text-sm font-medium text-neutral-300 hover:border-accent hover:text-accent-200"
          >
            Poser une question sur ce dossier
          </Link>
        </>
      ) : null}

      {reportCounts.length > 0 ? (
        <>
          <div className="mt-6 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {reportCounts.map((item) => (
              <Link
                key={item.label}
                href={`/dossiers/${project.id}/rapport?tab=${item.tab}`}
                className="rounded-xl border border-line bg-surface px-4 py-3.5 text-center transition-colors hover:border-line-strong"
              >
                <div className="text-[20px] font-semibold">{item.count}</div>
                <div className="mt-0.5 text-xs text-neutral-600">{item.label}</div>
              </Link>
            ))}
          </div>
          <Link
            href={`/dossiers/${project.id}/rapport`}
            className="mt-4 flex h-11 w-full items-center justify-center rounded-md border border-accent bg-accent/14 font-heading text-sm font-semibold text-accent-200"
          >
            Voir le rapport complet
          </Link>
        </>
      ) : null}

      <div className="mt-6 grid gap-2.5">
        {(documents ?? []).map((doc) => (
          <div
            key={doc.id}
            className="flex items-center gap-3.5 rounded-xl border border-line bg-surface px-4 py-3.5"
          >
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-medium">{doc.file_name}</div>
              <div className="mt-0.5 text-xs text-neutral-600">
                {formatSize(doc.byte_size)}
                {doc.page_count ? ` · ${doc.page_count} page${doc.page_count > 1 ? "s" : ""}` : ""}
                {" · "}
                {STATUS_LABELS[doc.status] ?? doc.status}
              </div>
            </div>
            <DeleteDocumentButton projectId={project.id} documentId={doc.id} fileName={doc.file_name} />
          </div>
        ))}
        {(documents ?? []).length === 0 ? (
          <p className="text-center text-sm text-neutral-600">
            Aucun document importé pour l&apos;instant.
          </p>
        ) : null}
      </div>

      <div className="mt-10 border-t border-line pt-6">
        <div className="mb-3 text-xs tracking-[0.08em] text-neutral-600 uppercase">Zone dangereuse</div>
        <DeleteProjectButton projectId={project.id} projectName={project.name} />
      </div>
    </div>
  );
}
