"use client";

import { useActionState } from "react";
import { startAnalysis } from "@/app/actions/analysis";

const ACTIVE_STATUSES = new Set(["queued", "processing", "extracting", "analyzing", "consolidating"]);

const STATUS_LABELS: Record<string, string> = {
  queued: "En attente…",
  processing: "Analyse en cours…",
  extracting: "Extraction en cours…",
  analyzing: "Analyse en cours…",
  consolidating: "Consolidation des résultats…",
  completed: "Analyse terminée",
  partial_failure: "Analyse terminée (avec des points non traités)",
  failed: "L'analyse a échoué",
};

export function AnalysisTrigger({
  projectId,
  currentStatus,
}: {
  projectId: string;
  currentStatus: string | null;
}) {
  const trigger = startAnalysis.bind(null, projectId);
  const [state, formAction, pending] = useActionState(trigger, undefined);
  const isActive = pending || (currentStatus ? ACTIVE_STATUSES.has(currentStatus) : false);

  return (
    <form action={formAction} className="mt-4">
      <button
        type="submit"
        disabled={isActive}
        className="h-11 w-full cursor-pointer rounded-md border border-accent bg-accent/14 font-heading text-sm font-semibold text-accent-200 transition-colors hover:bg-accent/22 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isActive ? (currentStatus ? STATUS_LABELS[currentStatus] : "Analyse en cours…") : "Lancer l'analyse IA"}
      </button>
      {state?.message && state.message !== "success" ? (
        <p className="mt-3 text-sm text-crit" role="alert">
          {state.message}
        </p>
      ) : null}
      {!isActive && currentStatus && STATUS_LABELS[currentStatus] ? (
        <p className="mt-2 text-center text-xs text-neutral-600">{STATUS_LABELS[currentStatus]}</p>
      ) : null}
    </form>
  );
}
