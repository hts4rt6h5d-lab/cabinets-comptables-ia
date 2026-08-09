"use client";

import { useTransition } from "react";
import { deleteProject } from "@/app/actions/deletion";

export function DeleteProjectButton({ projectId, projectName }: { projectId: string; projectName: string }) {
  const [isPending, startTransition] = useTransition();

  return (
    <button
      type="button"
      disabled={isPending}
      onClick={() => {
        if (
          !window.confirm(
            `Supprimer définitivement le dossier « ${projectName} » ? Tous ses documents, résultats d'analyse et conversations seront supprimés. Cette action est irréversible.`,
          )
        )
          return;
        startTransition(() => {
          void deleteProject(projectId);
        });
      }}
      className="h-11 w-full rounded-md border border-crit-line font-heading text-sm font-medium text-crit disabled:opacity-50"
    >
      {isPending ? "Suppression…" : "Supprimer ce dossier"}
    </button>
  );
}
