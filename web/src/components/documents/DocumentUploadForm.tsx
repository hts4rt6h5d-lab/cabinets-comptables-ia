"use client";

import { useActionState, useRef } from "react";
import { uploadDocument } from "@/app/actions/documents";

export function DocumentUploadForm({ projectId }: { projectId: string }) {
  const uploadWithProject = uploadDocument.bind(null, projectId);
  const [state, formAction, pending] = useActionState(uploadWithProject, undefined);
  const formRef = useRef<HTMLFormElement>(null);

  return (
    <form
      ref={formRef}
      action={async (formData) => {
        await formAction(formData);
        formRef.current?.reset();
      }}
      className="rounded-[14px] border border-dashed border-neutral-700 bg-surface p-5 text-center"
    >
      <label htmlFor="file" className="block cursor-pointer">
        <div className="mb-1 text-[15px]">Déposez un PDF, JPG ou PNG</div>
        <div className="text-xs text-neutral-600">Jusqu&apos;à 200 Mo par fichier</div>
      </label>
      <input
        id="file"
        name="file"
        type="file"
        accept="application/pdf,image/jpeg,image/png"
        required
        className="mt-3 block w-full text-sm text-neutral-400 file:mr-3 file:cursor-pointer file:rounded-md file:border file:border-line-strong file:bg-surface-2 file:px-3 file:py-2 file:text-sm file:text-text"
      />
      <button
        type="submit"
        disabled={pending}
        className="mt-4 h-11 w-full cursor-pointer rounded-md border border-accent bg-accent/14 font-heading text-sm font-semibold text-accent-200 transition-colors hover:bg-accent/22 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pending ? "Envoi…" : "Importer"}
      </button>
      {state?.message && state.message !== "success" ? (
        <p className="mt-3 text-sm text-crit" role="alert">
          {state.message}
        </p>
      ) : null}
    </form>
  );
}
