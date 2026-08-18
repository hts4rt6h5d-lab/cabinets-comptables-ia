"use client";

import { useActionState, useRef } from "react";
import { uploadDocument } from "@/app/actions/documents";
import { DOCUMENT_CATEGORIES, UNKNOWN_CATEGORY } from "@/lib/documents/categories";

const ACCEPTED_MIME_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "text/csv",
].join(",");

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
        <div className="mb-1 text-[15px]">Déposez un document</div>
        <div className="text-xs text-neutral-600">PDF, Word, Excel, CSV, JPG ou PNG — jusqu&apos;à 200 Mo</div>
      </label>
      <input
        id="file"
        name="file"
        type="file"
        accept={ACCEPTED_MIME_TYPES}
        required
        className="mt-3 block w-full text-sm text-neutral-400 file:mr-3 file:cursor-pointer file:rounded-md file:border file:border-line-strong file:bg-surface-2 file:px-3 file:py-2 file:text-sm file:text-text"
      />
      <label htmlFor="category" className="mt-3 block text-left text-xs text-neutral-500">
        Type de document
      </label>
      <select
        id="category"
        name="category"
        defaultValue={UNKNOWN_CATEGORY}
        className="mt-1.5 h-11 w-full rounded-md border border-line-strong bg-surface-2 px-3 text-sm text-text outline-none focus-visible:border-accent"
      >
        <option value={UNKNOWN_CATEGORY}>Je ne sais pas (identification automatique)</option>
        {DOCUMENT_CATEGORIES.map((category) => (
          <option key={category} value={category}>
            {category}
          </option>
        ))}
      </select>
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
