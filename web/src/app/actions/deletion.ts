"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/dal";
import { createClient } from "@/lib/supabase/server";

export type ActionState = { message?: string } | undefined;

// Deletes one document: its storage object first, then the database row.
// The DB row cascades to document_pages; everything derived from it
// (alerts, requirements, ... referencing this document as a source) keeps
// the fact but loses the citation, since source_document_id is
// "on delete set null" — deleting a document never silently deletes
// analysis results the user may still want to read.
export async function deleteDocument(projectId: string, documentId: string): Promise<ActionState> {
  const user = await requireUser();
  const supabase = await createClient();

  const { data: document } = await supabase
    .from("documents")
    .select("id, organization_id, storage_path")
    .eq("id", documentId)
    .eq("project_id", projectId)
    .single();
  if (!document) return { message: "Document introuvable." };

  await supabase.storage.from("documents").remove([document.storage_path]);

  const { error } = await supabase.from("documents").delete().eq("id", documentId);
  if (error) return { message: "La suppression a échoué. Réessayez." };

  await supabase.from("audit_events").insert({
    organization_id: document.organization_id,
    actor_id: user.profile.id,
    event_type: "document_deleted",
    target_table: "documents",
    target_id: documentId,
  });

  revalidatePath(`/dossiers/${projectId}`);
  return { message: "success" };
}

// Deletes an entire dossier: every document's storage object, then the
// project row — which cascades to every table that references project_id
// (documents, analyses, alerts, deadlines, requirements, checklist_items,
// financial_items, scoring_criteria, conversations, messages), per the
// "on delete cascade" foreign keys defined in the Étape 4 migrations.
export async function deleteProject(projectId: string): Promise<void> {
  const user = await requireUser();
  const supabase = await createClient();

  const { data: project } = await supabase
    .from("projects")
    .select("id, organization_id")
    .eq("id", projectId)
    .single();
  if (!project) redirect("/dossiers");

  const { data: documents } = await supabase.from("documents").select("storage_path").eq("project_id", projectId);
  const storagePaths = (documents ?? []).map((doc) => doc.storage_path);
  if (storagePaths.length > 0) {
    await supabase.storage.from("documents").remove(storagePaths);
  }

  await supabase.from("projects").delete().eq("id", projectId);

  await supabase.from("audit_events").insert({
    organization_id: project.organization_id,
    actor_id: user.profile.id,
    event_type: "project_deleted",
    target_table: "projects",
    target_id: projectId,
  });

  redirect("/dossiers");
}
