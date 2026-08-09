import { describe, expect, it, vi } from "vitest";
import { z } from "zod";

const streamMock = vi.fn();

vi.mock("@/lib/ai/client", () => ({
  anthropic: { messages: { stream: (...args: unknown[]) => streamMock(...args) } },
  ANALYSIS_MODEL: "claude-opus-5",
}));

const { runStructuredTask, MAX_ATTEMPTS } = await import("./run-task");

const schema = z.object({ value: z.string() });

function fakeStream(finalMessage: unknown) {
  return { finalMessage: () => Promise.resolve(finalMessage) };
}

describe("runStructuredTask", () => {
  it("returns validated data on a valid first response", async () => {
    streamMock.mockReset().mockReturnValueOnce(fakeStream({ parsed_output: { value: "ok" } }));

    const result = await runStructuredTask({ systemPrompt: "sys", userContent: "corpus", schema });

    expect(result).toEqual({ ok: true, data: { value: "ok" }, attempts: 1 });
    expect(streamMock).toHaveBeenCalledTimes(1);
  });

  it("retries when the model returns no parsed output, then succeeds", async () => {
    streamMock
      .mockReset()
      .mockReturnValueOnce(fakeStream({ parsed_output: null }))
      .mockReturnValueOnce(fakeStream({ parsed_output: { value: "second try" } }));

    const result = await runStructuredTask({ systemPrompt: "sys", userContent: "corpus", schema });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data).toEqual({ value: "second try" });
      expect(result.attempts).toBe(2);
    }
    expect(streamMock).toHaveBeenCalledTimes(2);
  });

  it("treats output that fails schema validation as a retryable failure", async () => {
    streamMock.mockReset().mockReturnValue(fakeStream({ parsed_output: { value: 42 } }));

    const result = await runStructuredTask({ systemPrompt: "sys", userContent: "corpus", schema });

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toBe("schema_validation_failed");
  });

  it("recovers from a thrown error (e.g. transport failure) on a later attempt", async () => {
    streamMock
      .mockReset()
      .mockImplementationOnce(() => {
        throw new Error("network unavailable");
      })
      .mockReturnValueOnce(fakeStream({ parsed_output: { value: "recovered" } }));

    const result = await runStructuredTask({ systemPrompt: "sys", userContent: "corpus", schema });

    expect(result.ok).toBe(true);
    if (result.ok) expect(result.attempts).toBe(2);
  });

  it("gives up after a bounded number of attempts — never retries forever", async () => {
    streamMock.mockReset().mockReturnValue(fakeStream({ parsed_output: null }));

    const result = await runStructuredTask({ systemPrompt: "sys", userContent: "corpus", schema });

    expect(result.ok).toBe(false);
    expect(streamMock).toHaveBeenCalledTimes(MAX_ATTEMPTS);
  });
});
