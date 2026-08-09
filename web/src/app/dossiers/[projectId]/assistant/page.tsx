import { notFound } from "next/navigation";
import { AssistantChat, type ChatMessage } from "@/components/assistant/AssistantChat";
import { requireUser } from "@/lib/dal";
import { formatSourceLabel } from "@/lib/report/source";
import { createClient } from "@/lib/supabase/server";

// askQuestion answers synchronously (a single Claude call over the project
// corpus) — 60s covers it comfortably even on Vercel Hobby's default ceiling.
export const maxDuration = 60;

export default async function AssistantPage({ params }: PageProps<"/dossiers/[projectId]/assistant">) {
  const { projectId } = await params;
  await requireUser();
  const supabase = await createClient();

  const { data: project } = await supabase.from("projects").select("id, name").eq("id", projectId).single();
  if (!project) notFound();

  const { data: documents } = await supabase.from("documents").select("id, file_name").eq("project_id", projectId);
  const fileNameById = new Map((documents ?? []).map((doc) => [doc.id, doc.file_name]));

  const { data: conversation } = await supabase
    .from("conversations")
    .select("id")
    .eq("project_id", projectId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  let messages: ChatMessage[] = [];
  if (conversation) {
    const { data: rows } = await supabase
      .from("messages")
      .select("*")
      .eq("conversation_id", conversation.id)
      .order("created_at", { ascending: true });
    messages = (rows ?? []).map((m) => ({
      id: m.id,
      role: m.role,
      content: m.content,
      confidence: m.confidence,
      sourceLabel: m.source_document_id
        ? formatSourceLabel({ source_document_id: m.source_document_id, source_page: m.source_page }, fileNameById)
        : null,
      documentId: m.source_document_id,
      page: m.source_page,
    }));
  }

  return <AssistantChat projectId={project.id} projectName={project.name} initialMessages={messages} />;
}
