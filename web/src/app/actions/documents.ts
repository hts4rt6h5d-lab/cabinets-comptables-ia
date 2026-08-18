"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/dal";
import { DOCUMENT_CATEGORIES, UNKNOWN_CATEGORY } from "@/lib/documents/categories";
import { computeChecksum } from "@/lib/documents/checksum";
import { runExtraction } from "@/lib/documents/extraction-pipeline";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { buildStoragePath } from "@/lib/documents/storage";
import { describeValidationError, validateFile } from "@/lib/documents/validate";
import { createClient } from "@/lib/supabase/server";

export type ActionState = { message?: string } | undefined;

export async function createProject(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  const name = String(formData.get("name") ?? "").trim();
  const clientName = String(formData.get("clientName") ?? "").trim();
  if (!name) {
    return { message: "Le nom du dossier est obligatoire." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("projects")
    .insert({
      organization_id: user.profile.organizationId,
      name,
      client_name: clientName,
      created_by: user.profile.id,
    })
    .select("id")
    .single();

  if (error || !data) {
    return { message: "La création du dossier a échoué. Réessayez." };
  }

  redirect(`/dossiers/${data.id}`);
}

export async function uploadDocument(
  projectId: string,
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireUser();

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { message: "Aucun fichier reçu." };
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const validation = validateFile({
    name: file.name,
    mimeType: file.type,
    size: file.size,
    headerBytes: bytes.subarray(0, 16),
  });
  if (!validation.ok) {
    return { message: describeValidationError(validation.error) };
  }

  const supabase = await createClient();

  // RLS also enforces this, but checking explicitly here means a wrong
  // projectId fails with a clear message instead of a storage-layer error.
  const { data: project } = await supabase
    .from("projects")
    .select("id, organization_id")
    .eq("id", projectId)
    .single();
  if (!project) {
    return { message: "Dossier introuvable." };
  }

  const rateLimit = await checkRateLimit(supabase, project.organization_id, "upload_document", {
    max: 60,
    windowSeconds: 60 * 60,
  });
  if (!rateLimit.allowed) {
    return { message: "Trop de fichiers importés récemment. Réessayez dans quelques minutes." };
  }

  const checksum = await computeChecksum(bytes);

  // The same file submitted twice (a double-click, or a resubmission after
  // the page didn't visibly update) must not create a second document — the
  // check here is a fast path; the unique index on (project_id, checksum)
  // is the authoritative guard against the race between two near-
  // simultaneous uploads.
  const { data: existingDocument } = await supabase
    .from("documents")
    .select("id")
    .eq("project_id", project.id)
    .eq("checksum", checksum)
    .maybeSingle();
  if (existingDocument) {
    return { message: "Ce fichier a déjà été importé dans ce dossier." };
  }

  const submittedCategory = String(formData.get("category") ?? UNKNOWN_CATEGORY);
  const docType = (DOCUMENT_CATEGORIES as readonly string[]).includes(submittedCategory)
    ? submittedCategory
    : null;

  const documentId = crypto.randomUUID();
  const storagePath = buildStoragePath({
    organizationId: project.organization_id,
    projectId: project.id,
    documentId,
    fileName: file.name,
  });

  const { error: uploadError } = await supabase.storage
    .from("documents")
    .upload(storagePath, file, { contentType: file.type, upsert: false });
  if (uploadError) {
    return { message: "L'envoi du fichier a échoué. Vérifiez votre connexion et réessayez." };
  }

  const { error: insertError } = await supabase.from("documents").insert({
    id: documentId,
    organization_id: project.organization_id,
    project_id: project.id,
    file_name: file.name,
    storage_path: storagePath,
    mime_type: file.type,
    byte_size: file.size,
    checksum,
    doc_type: docType,
    status: "validated",
  });
  if (insertError) {
    // Don't leave an orphaned file behind if the DB row couldn't be created.
    await supabase.storage.from("documents").remove([storagePath]);
    if (insertError.code === "23505") {
      return { message: "Ce fichier a déjà été importé dans ce dossier." };
    }
    return { message: "L'enregistrement du document a échoué. Réessayez." };
  }

  // Synchronous for now — see the comment on runExtraction for why this
  // moves to a background job in Étape 7.
  await runExtraction(documentId);

  revalidatePath(`/dossiers/${projectId}`);
  return { message: "success" };
}
