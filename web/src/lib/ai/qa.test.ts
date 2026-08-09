import { describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";

const streamMock = vi.fn();

vi.mock("@/lib/ai/client", () => ({
  anthropic: { messages: { stream: (...args: unknown[]) => streamMock(...args) } },
  ANALYSIS_MODEL: "claude-opus-5",
}));

const { answerQuestion } = await import("./qa");

type Row = Record<string, unknown>;

function fakeSupabase(tables: Record<string, Row[]>) {
  function makeBuilder(rows: Row[]) {
    let current = rows;
    const builder = {
      select() {
        return builder;
      },
      eq(column: string, value: unknown) {
        current = current.filter((row) => row[column] === value);
        return builder;
      },
      in(column: string, values: unknown[]) {
        current = current.filter((row) => values.includes(row[column]));
        return builder;
      },
      order(column: string) {
        current = [...current].sort((a, b) => {
          const left = a[column];
          const right = b[column];
          if (typeof left === "number" && typeof right === "number") return left - right;
          return String(left).localeCompare(String(right));
        });
        return builder;
      },
      then(resolve: (value: { data: Row[]; error: null }) => void) {
        resolve({ data: current, error: null });
      },
    };
    return builder;
  }

  return {
    from(table: string) {
      return makeBuilder(tables[table] ?? []);
    },
  } as unknown as SupabaseClient<Database>;
}

function fakeStream(finalMessage: unknown) {
  return { finalMessage: () => Promise.resolve(finalMessage) };
}

const documentsAndPages = {
  documents: [
    { id: "doc-1", file_name: "CCAP.pdf", project_id: "project-1", status: "extracted", created_at: "1" },
  ],
  document_pages: [{ document_id: "doc-1", page_number: 31, raw_text: "Pénalité de 480 € par jour.", requires_ocr: false }],
};

describe("answerQuestion", () => {
  it("never calls the model and returns an honest message when the project has no extracted text", async () => {
    streamMock.mockReset();
    const supabase = fakeSupabase({ documents: [], document_pages: [] });

    const result = await answerQuestion(supabase, "project-1", "Quelle est la pénalité de retard ?");

    expect(streamMock).not.toHaveBeenCalled();
    expect(result.confidence).toBe("not_found");
    expect(result.sourceDocumentId).toBeNull();
  });

  it("resolves the cited filename back to a real document id", async () => {
    streamMock.mockReset().mockReturnValueOnce(
      fakeStream({
        parsed_output: {
          answer: "480 € par jour calendaire.",
          confidence: "confirmed",
          source_document: "CCAP.pdf",
          source_page: 31,
          source_section: null,
          insufficient_evidence: false,
        },
      }),
    );
    const supabase = fakeSupabase(documentsAndPages);

    const result = await answerQuestion(supabase, "project-1", "Quelle est la pénalité de retard ?");

    expect(result).toEqual({
      content: "480 € par jour calendaire.",
      confidence: "confirmed",
      sourceDocumentId: "doc-1",
      sourcePage: 31,
    });
  });

  it("returns the fixed 'insufficient evidence' sentence rather than a risky guess", async () => {
    streamMock.mockReset().mockReturnValueOnce(
      fakeStream({
        parsed_output: {
          answer: "Je ne trouve pas cette information avec suffisamment de certitude.",
          confidence: "not_found",
          source_document: "",
          source_page: null,
          source_section: null,
          insufficient_evidence: true,
        },
      }),
    );
    const supabase = fakeSupabase(documentsAndPages);

    const result = await answerQuestion(supabase, "project-1", "Quel est le prix du marché ?");

    expect(result.content).toBe("Je ne trouve pas cette information avec suffisamment de certitude.");
    expect(result.sourceDocumentId).toBeNull();
  });

  it("degrades to a technical-error message instead of throwing when the model never returns valid output", async () => {
    streamMock.mockReset().mockReturnValue(fakeStream({ parsed_output: null }));
    const supabase = fakeSupabase(documentsAndPages);

    const result = await answerQuestion(supabase, "project-1", "Quel est le prix du marché ?");

    expect(result.confidence).toBeNull();
    expect(result.content).toContain("erreur");
  });
});
