"use server";

import { revalidatePath } from "next/cache";
import { answerQuestion } from "@/lib/ai/qa";
import { requireUser } from "@/lib/dal";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { createClient } from "@/lib/supabase/server";

export type ActionState = { message?: string } | undefined;

// One conversation per project — reused across visits so the chat history
// persists, matching the brief's "if the user closes the app and comes
// back, state is recovered" requirement.
async function getOrCreateConversationId(projectId: string, organizationId: string, userId: string): Promise<string | null> {
  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("conversations")
    .select("id")
    .eq("project_id", projectId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (existing) return existing.id;

  const { data: created } = await supabase
    .from("conversations")
    .insert({ organization_id: organizationId, project_id: projectId, created_by: userId })
    .select("id")
    .single();
  return created?.id ?? null;
}

// Answers synchronously (unlike the batch analysis pipeline): a Q&A turn is
// a normal chat exchange, not a long-running background job, so the request
// waits for the answer the same way a chat UI naturally would. Every
// question re-sends the whole project corpus to Claude — simple and
// reliable at the scale this app targets, but it means cost and latency
// grow with the corpus size; that trade-off is noted for a future
// retrieval-based version if dossiers get much larger.
export async function askQuestion(
  projectId: string,
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  const question = String(formData.get("question") ?? "").trim();
  if (!question) return { message: "Posez une question." };

  const supabase = await createClient();
  const { data: project } = await supabase
    .from("projects")
    .select("id, organization_id")
    .eq("id", projectId)
    .single();
  if (!project) return { message: "Dossier introuvable." };

  const rateLimit = await checkRateLimit(supabase, project.organization_id, "ask_question", {
    max: 30,
    windowSeconds: 10 * 60,
  });
  if (!rateLimit.allowed) {
    return { message: "Trop de questions posées récemment. Patientez quelques minutes." };
  }

  const conversationId = await getOrCreateConversationId(projectId, project.organization_id, user.profile.id);
  if (!conversationId) return { message: "Impossible de démarrer la conversation. Réessayez." };

  const { error: userMessageError } = await supabase.from("messages").insert({
    organization_id: project.organization_id,
    conversation_id: conversationId,
    role: "user",
    content: question,
  });
  if (userMessageError) return { message: "L'envoi de la question a échoué. Réessayez." };

  const answer = await answerQuestion(supabase, projectId, question);

  await supabase.from("messages").insert({
    organization_id: project.organization_id,
    conversation_id: conversationId,
    role: "assistant",
    content: answer.content,
    confidence: answer.confidence,
    source_document_id: answer.sourceDocumentId,
    source_page: answer.sourcePage,
  });

  revalidatePath(`/dossiers/${projectId}/assistant`);
  return { message: "success" };
}
