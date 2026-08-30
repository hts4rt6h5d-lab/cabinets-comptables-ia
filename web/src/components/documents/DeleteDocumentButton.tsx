"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { deleteDocument } from "@/app/actions/deletion";

export function DeleteDocumentButton({
  projectId,
  documentId,
  fileName,
}: {
  projectId: string;
  documentId: string;
  fileName: string;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="flex-none">
      <button
        type="button"
        disabled={isPending}
        aria-label={`Supprimer ${fileName}`}
        onClick={() => {
          if (!window.confirm(`Supprimer définitivement « ${fileName} » ? Cette action est irréversible.`)) return;
          setError(null);
          startTransition(async () => {
            const result = await deleteDocument(projectId, documentId);
            if (result?.message && result.message !== "success") {
              setError(result.message);
              return;
            }
            router.refresh();
          });
        }}
        className="text-neutral-500 hover:text-crit disabled:opacity-50"
      >
        ✕
      </button>
      {error ? <p className="mt-1 text-xs text-crit">{error}</p> : null}
    </div>
  );
}
