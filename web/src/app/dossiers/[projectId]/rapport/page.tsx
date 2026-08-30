import Link from "next/link";
import { notFound } from "next/navigation";
import { ReportTabs, type ReportData } from "@/components/report/ReportTabs";
import type { Summary } from "@/lib/ai/schemas";
import { requireUser } from "@/lib/dal";
import { formatSourceLabel, isCitable } from "@/lib/report/source";
import { REPORT_READY_STATUSES } from "@/lib/report/status-labels";
import { createClient } from "@/lib/supabase/server";

function formatDeadlineDate(iso: string): string {
  return new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric" }).format(new Date(iso));
}

function daysUntilNextDeadline(deadlines: { event_at: string }[]): number | null {
  const now = Date.now();
  const next = deadlines.find((d) => new Date(d.event_at).getTime() >= now);
  if (!next) return null;
  return Math.max(0, Math.ceil((new Date(next.event_at).getTime() - now) / (1000 * 60 * 60 * 24)));
}

export default async function ReportPage({ params, searchParams }: PageProps<"/dossiers/[projectId]/rapport">) {
  const { projectId } = await params;
  const { tab } = await searchParams;
  await requireUser();
  const supabase = await createClient();

  const { data: project } = await supabase
    .from("projects")
    .select("id, name, client_name, document_family, document_type")
    .eq("id", projectId)
    .single();
  if (!project) notFound();

  const { data: documents } = await supabase
    .from("documents")
    .select("id, file_name")
    .eq("project_id", projectId);
  const fileNameById = new Map((documents ?? []).map((doc) => [doc.id, doc.file_name]));

  const { data: latestAnalysis } = await supabase
    .from("analyses")
    .select("id, status, pages_total, completed_at")
    .eq("project_id", projectId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!latestAnalysis || !REPORT_READY_STATUSES.has(latestAnalysis.status)) {
    return (
      <div className="mx-auto w-full max-w-[560px] px-4 py-16 text-center">
        <h2 className="mb-2 text-[20px]">Le rapport n&apos;est pas encore disponible</h2>
        <p className="mb-6 text-sm text-neutral-600">
          Lancez l&apos;analyse IA depuis la page du dossier pour générer un rapport sourcé.
        </p>
        <Link
          href={`/dossiers/${projectId}`}
          className="inline-flex h-11 items-center rounded-md border border-accent bg-accent px-4 font-heading text-sm font-semibold text-white"
        >
          Retour au dossier
        </Link>
      </div>
    );
  }

  const analysisId = latestAnalysis.id;

  const [summarySection, alertsRows, deadlinesRows, requirementsRows, checklistRows, financialRows, scoringRows] =
    await Promise.all([
      supabase
        .from("analysis_sections")
        .select("raw_output")
        .eq("analysis_id", analysisId)
        .eq("section_type", "summary")
        .maybeSingle(),
      supabase.from("alerts").select("*").eq("analysis_id", analysisId).order("created_at", { ascending: true }),
      supabase.from("deadlines").select("*").eq("analysis_id", analysisId).order("event_at", { ascending: true }),
      supabase
        .from("requirements")
        .select("*")
        .eq("analysis_id", analysisId)
        .order("created_at", { ascending: true }),
      supabase
        .from("checklist_items")
        .select("*")
        .eq("project_id", projectId)
        .order("created_at", { ascending: true }),
      supabase
        .from("financial_items")
        .select("*")
        .eq("analysis_id", analysisId)
        .order("created_at", { ascending: true }),
      supabase
        .from("scoring_criteria")
        .select("*")
        .eq("analysis_id", analysisId)
        .order("weight_percent", { ascending: false }),
    ]);

  const summary = (summarySection.data?.raw_output as unknown as Summary | null) ?? { quick: [], detailed: [] };
  const alerts = alertsRows.data ?? [];
  const deadlines = deadlinesRows.data ?? [];
  const requirements = requirementsRows.data ?? [];
  const checklist = checklistRows.data ?? [];
  const financial = financialRows.data ?? [];
  const scoring = scoringRows.data ?? [];

  const daysUntilNext = daysUntilNextDeadline(deadlines);
  const nextDeadlineLabel = daysUntilNext !== null ? `${daysUntilNext} jours` : "Aucune";

  const criticalCount = alerts.filter((a) => a.level === "critical").length;

  const reportData: ReportData = {
    projectId,
    dossier: {
      name: project.name,
      client: project.client_name || "Client non renseigné",
      type: project.document_type || project.document_family || "Dossier",
      documentsCount: documents?.length ?? 0,
      pagesAnalyzed: latestAnalysis.pages_total,
    },
    stats: [
      { value: String(latestAnalysis.pages_total), label: "pages analysées", priority: "neutral" },
      { value: String(requirements.length), label: "exigences détectées", priority: "neutral" },
      { value: String(criticalCount), label: "alertes critiques", priority: criticalCount > 0 ? "critical" : "neutral" },
      { value: nextDeadlineLabel, label: "avant la prochaine échéance", priority: "important" },
    ],
    summaryQuick: summary.quick,
    summaryDetail: summary.detailed,
    alerts: alerts.map((a) => ({
      id: a.id,
      level: a.level,
      title: a.title,
      explanation: a.explanation,
      consequence: a.consequence,
      recommendedAction: a.recommended_action,
      confidence: a.confidence,
      sourceLabel: formatSourceLabel(a, fileNameById),
      documentId: isCitable(a) ? a.source_document_id : null,
      page: isCitable(a) ? a.source_page : null,
    })),
    deadlines: deadlines.map((d) => ({
      id: d.id,
      date: formatDeadlineDate(d.event_at),
      title: d.title,
      note: d.note,
      confidence: d.confidence,
      sourceLabel: formatSourceLabel({ source_document_id: d.source_document_id, source_page: d.source_page }, fileNameById),
    })),
    requirements: requirements.map((r) => ({
      id: r.id,
      category: r.category,
      importance: r.importance,
      description: r.description,
      confidence: r.confidence,
      sourceLabel: formatSourceLabel(r, fileNameById),
      documentId: isCitable(r) ? r.source_document_id : null,
      page: isCitable(r) ? r.source_page : null,
    })),
    checklist: checklist.map((c) => ({
      id: c.id,
      label: c.label,
      isChecked: c.is_checked,
      sourceLabel: c.source_document_id
        ? formatSourceLabel({ source_document_id: c.source_document_id, source_page: c.source_page }, fileNameById)
        : null,
      documentId: c.source_document_id && c.source_page !== null ? c.source_document_id : null,
      page: c.source_page,
    })),
    finance: financial.map((f) => ({
      id: f.id,
      label: f.label,
      valueText: f.value_text,
      confidence: f.confidence,
      sourceLabel: formatSourceLabel(f, fileNameById),
    })),
    scoring: {
      applicable: scoring.length > 0,
      criteria: scoring.map((s) => ({ id: s.id, label: s.label, weightPercent: s.weight_percent, note: s.note })),
    },
  };

  return <ReportTabs data={reportData} initialTab={Array.isArray(tab) ? tab[0] : tab} />;
}
