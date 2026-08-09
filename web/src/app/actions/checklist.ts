"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/dal";
import { createClient } from "@/lib/supabase/server";

// Every mutation re-checks the project belongs to the caller's org via a
// select before writing — RLS already enforces this at the database level,
// but failing with a clear message here beats a generic RLS rejection.
async function assertProjectAccess(projectId: string) {
  const supabase = await createClient();
  const { data: project } = await supabase
    .from("projects")
    .select("id, organization_id")
    .eq("id", projectId)
    .single();
  if (!project) throw new Error("project_not_found");
  return project;
}

export async function toggleChecklistItem(projectId: string, itemId: string, isChecked: boolean): Promise<void> {
  const user = await requireUser();
  await assertProjectAccess(projectId);
  const supabase = await createClient();

  await supabase
    .from("checklist_items")
    .update({
      is_checked: isChecked,
      checked_by: isChecked ? user.profile.id : null,
      checked_at: isChecked ? new Date().toISOString() : null,
    })
    .eq("id", itemId)
    .eq("project_id", projectId);

  revalidatePath(`/dossiers/${projectId}/rapport`);
}

export async function addChecklistItem(projectId: string, label: string): Promise<void> {
  const trimmed = label.trim();
  if (!trimmed) return;
  const user = await requireUser();
  const project = await assertProjectAccess(projectId);
  const supabase = await createClient();

  await supabase.from("checklist_items").insert({
    organization_id: project.organization_id,
    project_id: projectId,
    label: trimmed,
    created_by: user.profile.id,
  });

  revalidatePath(`/dossiers/${projectId}/rapport`);
}

export async function updateChecklistItem(projectId: string, itemId: string, label: string): Promise<void> {
  const trimmed = label.trim();
  if (!trimmed) return;
  await requireUser();
  await assertProjectAccess(projectId);
  const supabase = await createClient();

  await supabase.from("checklist_items").update({ label: trimmed }).eq("id", itemId).eq("project_id", projectId);

  revalidatePath(`/dossiers/${projectId}/rapport`);
}

export async function deleteChecklistItem(projectId: string, itemId: string): Promise<void> {
  await requireUser();
  await assertProjectAccess(projectId);
  const supabase = await createClient();

  await supabase.from("checklist_items").delete().eq("id", itemId).eq("project_id", projectId);

  revalidatePath(`/dossiers/${projectId}/rapport`);
}
