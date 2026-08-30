"use client";

import { useActionState } from "react";
import { startAnalysis } from "@/app/actions/analysis";
import { AI_DISCLAIMER } from "@/lib/report/copy";
import { PIPELINE_STATUS_LABELS } from "@/lib/report/status-labels";
import type { PipelineStatus } from "@/lib/supabase/database.types";

const ACTIVE_STATUSES = new Set<PipelineStatus>(["queued", "processing", "extracting", "analyzing", "consolidating"]);

function isPipelineStatus(value: string): value is PipelineStatus {
  return value in PIPELINE_STATUS_LABELS;
}

export function AnalysisTrigger({
  projectId,
  currentStatus,
}: {
  projectId: string;
  currentStatus: string | null;
}) {
  const trigger = startAnalysis.bind(null, projectId);
  const [state, formAction, pending] = useActionState(trigger, undefined);
  const status = currentStatus && isPipelineStatus(currentStatus) ? currentStatus : null;
  const isActive = pending || (status ? ACTIVE_STATUSES.has(status) : false);

  return (
    <form action={formAction} className="mt-4">
      <button
        type="submit"
        disabled={isActive}
        className="h-11 w-full cursor-pointer rounded-md border border-accent bg-accent font-heading text-sm font-semibold text-white transition-colors hover:bg-accent-700 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isActive ? (status ? PIPELINE_STATUS_LABELS[status] : "Analyse en cours…") : "Lancer l'analyse IA"}
      </button>
      <p className="mt-2.5 text-center text-[12.5px] leading-relaxed text-neutral-500">{AI_DISCLAIMER}</p>
      {state?.message && state.message !== "success" ? (
        <p className="mt-3 text-sm text-crit" role="alert">
          {state.message}
        </p>
      ) : null}
      {!isActive && status ? (
        <p className="mt-2 text-center text-xs text-neutral-500">{PIPELINE_STATUS_LABELS[status]}</p>
      ) : null}
    </form>
  );
}
