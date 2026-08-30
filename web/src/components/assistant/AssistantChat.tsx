"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useOptimistic, useState, useTransition } from "react";
import { askQuestion } from "@/app/actions/assistant";
import { Source } from "@/components/report/Source";
import { AI_DISCLAIMER } from "@/lib/report/copy";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  confidence: "confirmed" | "to_verify" | "not_found" | null;
  sourceLabel: string | null;
  documentId: string | null;
  page: number | null;
}

export function AssistantChat({
  projectId,
  projectName,
  initialMessages,
}: {
  projectId: string;
  projectName: string;
  initialMessages: ChatMessage[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [optimisticMessages, addOptimistic] = useOptimistic(initialMessages, (state, message: ChatMessage) => [
    ...state,
    message,
  ]);
  const [question, setQuestion] = useState("");
  const [error, setError] = useState<string | null>(null);
  const backHref = `/dossiers/${projectId}/assistant`;

  function handleSubmit(formData: FormData) {
    const text = String(formData.get("question") ?? "").trim();
    if (!text) return;
    setQuestion("");
    setError(null);
    startTransition(async () => {
      addOptimistic({
        id: `pending-${crypto.randomUUID()}`,
        role: "user",
        content: text,
        confidence: null,
        sourceLabel: null,
        documentId: null,
        page: null,
      });
      const result = await askQuestion(projectId, undefined, formData);
      if (result?.message && result.message !== "success") {
        setError(result.message);
      }
      router.refresh();
    });
  }

  return (
    <div className="mx-auto flex min-h-full max-w-[820px] flex-col px-4 py-5">
      <div className="mb-4 rounded-xl border border-line bg-surface px-4 py-3 text-sm text-neutral-600">
        Les réponses portent uniquement sur les documents du dossier <span className="text-text">{projectName}</span>.{" "}
        {AI_DISCLAIMER}
      </div>

      <div className="grid flex-1 gap-3.5">
        {optimisticMessages.length === 0 ? (
          <p className="text-center text-sm text-neutral-500">Posez une question sur ce dossier.</p>
        ) : null}
        {optimisticMessages.map((m) => (
          <div key={m.id} className={m.role === "user" ? "ml-auto max-w-[85%]" : "mr-auto max-w-[85%]"}>
            <div
              className={`rounded-xl px-4 py-3 text-sm leading-relaxed ${
                m.role === "user" ? "bg-accent-100 text-accent-800" : "border border-line bg-surface text-neutral-800"
              }`}
            >
              <div className="text-wrap-pretty">{m.content}</div>
              {m.role === "assistant" && m.confidence === "to_verify" ? (
                <div className="mt-2 text-xs text-warn">À vérifier humainement</div>
              ) : null}
              {m.role === "assistant" && m.sourceLabel ? (
                <div className="mt-2.5 flex items-center gap-2.5 border-t border-line pt-2.5">
                  <Source label={m.sourceLabel} />
                  {m.documentId && m.page !== null ? (
                    <Link
                      href={`/dossiers/${projectId}/lecteur/${m.documentId}?page=${m.page}&back=${encodeURIComponent(backHref)}`}
                      className="ml-auto text-xs text-accent-700 hover:underline"
                    >
                      Voir la source
                    </Link>
                  ) : null}
                </div>
              ) : null}
            </div>
          </div>
        ))}
        {isPending ? <div className="mr-auto text-xs text-neutral-500">L&apos;assistant réfléchit…</div> : null}
      </div>

      {error ? (
        <p className="mt-3 text-sm text-crit" role="alert">
          {error}
        </p>
      ) : null}

      <form action={handleSubmit} className="mt-4 flex gap-2">
        <input
          type="text"
          name="question"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Posez une question sur ce dossier…"
          className="h-11 flex-1 rounded-md border border-line-strong bg-transparent px-3 text-sm outline-none focus:border-accent"
        />
        <button
          type="submit"
          disabled={isPending || !question.trim()}
          className="h-11 flex-none rounded-md border border-accent bg-accent px-4 font-heading text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
        >
          Envoyer
        </button>
      </form>
    </div>
  );
}
