"use client";

import { useActionState } from "react";
import { createProject } from "@/app/actions/documents";
import { AuthField } from "@/components/auth/AuthField";

export default function NewProjectPage() {
  const [state, formAction, pending] = useActionState(createProject, undefined);

  return (
    <div className="flex flex-1 flex-col items-center justify-center px-6 py-8">
      <div className="w-full max-w-[380px]">
        <h2 className="mb-1.5 text-[26px]">Nouveau dossier</h2>
        <p className="mb-6 text-sm text-neutral-500">
          Nommez le dossier avant d&apos;y importer vos documents.
        </p>

        <form action={formAction} className="grid gap-4">
          <AuthField id="name" name="name" label="Nom du dossier" required />
          <AuthField id="clientName" name="clientName" label="Client / donneur d'ordre" />

          {state?.message ? (
            <p className="text-sm text-crit" role="alert">
              {state.message}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={pending}
            className="h-12 w-full cursor-pointer rounded-[10px] border border-accent bg-accent/14 font-heading text-sm font-semibold text-accent-200 transition-colors hover:bg-accent/22 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {pending ? "Création…" : "Créer le dossier"}
          </button>
        </form>
      </div>
    </div>
  );
}
