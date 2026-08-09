import type { SupabaseClient } from "@supabase/supabase-js";
import { buildProjectCorpus } from "@/lib/ai/corpus";
import { DOCUMENT_QA_PROMPT } from "@/lib/ai/prompts";
import { runStructuredTask } from "@/lib/ai/run-task";
import { qaAnswerSchema } from "@/lib/ai/schemas";
import type { ConfidenceLevel, Database } from "@/lib/supabase/database.types";

const INSUFFICIENT_EVIDENCE_ANSWER = "Je ne trouve pas cette information avec suffisamment de certitude.";

export interface QaResult {
  content: string;
  confidence: ConfidenceLevel | null;
  sourceDocumentId: string | null;
  sourcePage: number | null;
}

// The assistant only ever reads from the asking organization's own project
// corpus (built the same way the batch pipeline does) — there is no path
// here that could pull in another organization's documents.
export async function answerQuestion(
  supabase: SupabaseClient<Database>,
  projectId: string,
  question: string,
): Promise<QaResult> {
  const corpus = await buildProjectCorpus(supabase, projectId);
  if (!corpus.text) {
    return {
      content: "Aucun document analysé n'est disponible pour ce dossier. Importez des documents avant de poser une question.",
      confidence: "not_found",
      sourceDocumentId: null,
      sourcePage: null,
    };
  }

  const documentIdByFileName = new Map(corpus.documents.map((doc) => [doc.fileName, doc.id]));
  const userContent = `${corpus.text}\n\n=== QUESTION DE L'UTILISATEUR ===\n${question}`;

  const result = await runStructuredTask({
    systemPrompt: DOCUMENT_QA_PROMPT,
    userContent,
    schema: qaAnswerSchema,
    maxTokens: 4_000,
  });

  if (!result.ok) {
    return {
      content: "Une erreur technique est survenue pendant la recherche de réponse. Réessayez.",
      confidence: null,
      sourceDocumentId: null,
      sourcePage: null,
    };
  }

  const { data } = result;
  if (data.insufficient_evidence) {
    return { content: INSUFFICIENT_EVIDENCE_ANSWER, confidence: "not_found", sourceDocumentId: null, sourcePage: null };
  }

  return {
    content: data.answer,
    confidence: data.confidence,
    sourceDocumentId: documentIdByFileName.get(data.source_document) ?? null,
    sourcePage: data.source_page,
  };
}
