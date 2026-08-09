import type { z } from "zod";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { anthropic, ANALYSIS_MODEL } from "@/lib/ai/client";

// Bounded retry — the brief requires "controlled retry, never infinite loop"
// when the model returns invalid structured output. This is a *separate*
// concern from the SDK's own transport-level retries (429/5xx/network),
// which the SDK already handles internally before a response ever reaches
// here.
export const MAX_ATTEMPTS = 3;
const DEFAULT_MAX_TOKENS = 16_000;

export interface RunTaskSuccess<T> {
  ok: true;
  data: T;
  attempts: number;
}

export interface RunTaskFailure {
  ok: false;
  error: string;
  attempts: number;
}

export type RunTaskResult<T> = RunTaskSuccess<T> | RunTaskFailure;

export interface RunStructuredTaskParams<S extends z.ZodType> {
  systemPrompt: string;
  userContent: string;
  schema: S;
  maxTokens?: number;
}

// Runs a single-shot structured-extraction call against Claude, validating
// the output against `schema` and retrying (bounded) on invalid or
// unparseable responses. Never retries indefinitely: after MAX_ATTEMPTS the
// caller gets a typed failure it can turn into a 'failed' analysis_sections
// row rather than hanging the pipeline.
export async function runStructuredTask<S extends z.ZodType>(
  params: RunStructuredTaskParams<S>,
): Promise<RunTaskResult<z.infer<S>>> {
  const { systemPrompt, userContent, schema, maxTokens = DEFAULT_MAX_TOKENS } = params;

  let lastError = "unknown_error";
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      const stream = anthropic.messages.stream({
        model: ANALYSIS_MODEL,
        max_tokens: maxTokens,
        thinking: { type: "adaptive" },
        system: systemPrompt,
        messages: [{ role: "user", content: userContent }],
        output_config: { format: zodOutputFormat(schema) },
      });
      const finalMessage = await stream.finalMessage();
      const parsedOutput: unknown = finalMessage.parsed_output;

      if (parsedOutput === null || parsedOutput === undefined) {
        lastError = "empty_structured_output";
        continue;
      }

      const validation = schema.safeParse(parsedOutput);
      if (!validation.success) {
        lastError = "schema_validation_failed";
        continue;
      }

      return { ok: true, data: validation.data, attempts: attempt };
    } catch (err) {
      lastError = err instanceof Error ? err.message : "unknown_error";
    }
  }

  return { ok: false, error: lastError, attempts: MAX_ATTEMPTS };
}
