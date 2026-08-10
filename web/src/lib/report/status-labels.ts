import type { PipelineStatus } from "@/lib/supabase/database.types";

// Plain-French labels for the pipeline_status enum shared by projects.status
// and analyses.status — the brief is explicit that the user should never see
// a raw technical status string ("queued", "partial_failure", ...).
// The two terminal statuses that mean "there's a report to show" — a
// partial_failure still surfaces whatever sections did complete.
export const REPORT_READY_STATUSES = new Set<PipelineStatus>(["completed", "partial_failure"]);

export const PIPELINE_STATUS_LABELS: Record<PipelineStatus, string> = {
  uploaded: "Documents reçus",
  queued: "En attente d'analyse",
  processing: "Analyse en cours…",
  extracting: "Extraction en cours…",
  analyzing: "Analyse en cours…",
  consolidating: "Consolidation des résultats…",
  completed: "Analyse terminée",
  partial_failure: "Analyse terminée (avec des points non traités)",
  failed: "L'analyse a échoué",
};
