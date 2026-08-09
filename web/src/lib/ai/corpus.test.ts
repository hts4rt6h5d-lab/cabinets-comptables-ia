import { describe, expect, it } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import { buildProjectCorpus, MAX_CORPUS_CHARS } from "./corpus";

type Row = Record<string, unknown>;

// A minimal stand-in for the chainable Supabase query builder, just enough
// to exercise the .select().eq().in().order() shape corpus.ts calls. Real
// RLS/query correctness is covered by supabase/tests/*.sql against a real
// Postgres instance — this only tests buildProjectCorpus's own logic
// (marker formatting, OCR skipping, the truncation safety cap).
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

describe("buildProjectCorpus", () => {
  it("returns an empty corpus when the project has no extracted documents", async () => {
    const supabase = fakeSupabase({ documents: [], document_pages: [] });
    const corpus = await buildProjectCorpus(supabase, "project-1");
    expect(corpus).toEqual({ text: "", documents: [], pageCount: 0, truncated: false });
  });

  it("builds a source-marker-delimited corpus from extracted pages, in page order", async () => {
    const supabase = fakeSupabase({
      documents: [
        { id: "doc-1", file_name: "CCTP.pdf", project_id: "project-1", status: "extracted", created_at: "1" },
      ],
      document_pages: [
        { document_id: "doc-1", page_number: 2, raw_text: "page deux", requires_ocr: false },
        { document_id: "doc-1", page_number: 1, raw_text: "page un", requires_ocr: false },
      ],
    });

    const corpus = await buildProjectCorpus(supabase, "project-1");

    expect(corpus.truncated).toBe(false);
    expect(corpus.pageCount).toBe(2);
    expect(corpus.documents).toEqual([{ id: "doc-1", fileName: "CCTP.pdf" }]);
    const pageOneIndex = corpus.text.indexOf("=== CCTP.pdf — page 1 ===");
    const pageTwoIndex = corpus.text.indexOf("=== CCTP.pdf — page 2 ===");
    expect(pageOneIndex).toBeGreaterThanOrEqual(0);
    expect(pageTwoIndex).toBeGreaterThan(pageOneIndex);
    expect(corpus.text).toContain("page un");
    expect(corpus.text).toContain("page deux");
  });

  it("skips pages that still require OCR and pages with no extracted text", async () => {
    const supabase = fakeSupabase({
      documents: [
        { id: "doc-1", file_name: "scan.pdf", project_id: "project-1", status: "ocr_required", created_at: "1" },
      ],
      document_pages: [
        { document_id: "doc-1", page_number: 1, raw_text: "", requires_ocr: true },
        { document_id: "doc-1", page_number: 2, raw_text: "   ", requires_ocr: false },
      ],
    });

    const corpus = await buildProjectCorpus(supabase, "project-1");

    expect(corpus.text).toBe("");
    expect(corpus.documents).toEqual([]);
  });

  it("truncates rather than sending an unbounded amount of text in one prompt", async () => {
    const hugePage = "x".repeat(MAX_CORPUS_CHARS + 1000);
    const supabase = fakeSupabase({
      documents: [
        { id: "doc-1", file_name: "big.pdf", project_id: "project-1", status: "extracted", created_at: "1" },
      ],
      document_pages: [
        { document_id: "doc-1", page_number: 1, raw_text: hugePage, requires_ocr: false },
        { document_id: "doc-1", page_number: 2, raw_text: "more text", requires_ocr: false },
      ],
    });

    const corpus = await buildProjectCorpus(supabase, "project-1");

    expect(corpus.truncated).toBe(true);
    expect(corpus.text.length).toBeLessThanOrEqual(MAX_CORPUS_CHARS);
  });
});
