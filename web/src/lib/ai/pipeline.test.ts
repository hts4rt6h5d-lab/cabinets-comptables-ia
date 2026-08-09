import { beforeEach, describe, expect, it, vi } from "vitest";

const buildProjectCorpusMock = vi.fn();
const runStructuredTaskMock = vi.fn();

vi.mock("@/lib/ai/corpus", () => ({ buildProjectCorpus: (...args: unknown[]) => buildProjectCorpusMock(...args) }));
vi.mock("@/lib/ai/run-task", () => ({ runStructuredTask: (...args: unknown[]) => runStructuredTaskMock(...args) }));

const createClientMock = vi.fn();
vi.mock("@/lib/supabase/server", () => ({ createClient: () => createClientMock() }));

const { runAnalysis } = await import("./pipeline");
const prompts = await import("@/lib/ai/prompts");

type Row = Record<string, unknown>;

// A minimal generic in-memory stand-in for the chainable, thenable
// PostgrestFilterBuilder — good enough to exercise pipeline.ts's real
// control flow (idempotence guard, per-section persistence, status
// aggregation) without a live Supabase project or a live Claude API call.
function createFakeSupabase(store: Record<string, Row[]>) {
  function builderFor(table: string) {
    store[table] = store[table] ?? [];
    let mode: "select" | "insert" | "update" | "delete" = "select";
    let payload: Row | Row[] | null = null;
    const filters: Array<(row: Row) => boolean> = [];
    let single = false;
    let maybeSingle = false;

    function exec() {
      if (mode === "insert") {
        const rows = (Array.isArray(payload) ? payload : [payload]) as Row[];
        const inserted = rows.map((row) => ({ id: row.id ?? `id-${store[table].length}-${Math.random()}`, ...row }));
        store[table].push(...inserted);
        return { data: single ? inserted[0] : inserted, error: null };
      }
      if (mode === "update") {
        const matching = store[table].filter((row) => filters.every((f) => f(row)));
        matching.forEach((row) => Object.assign(row, payload));
        return { data: matching, error: null };
      }
      if (mode === "delete") {
        store[table] = store[table].filter((row) => !filters.every((f) => f(row)));
        return { data: null, error: null };
      }
      const result = store[table].filter((row) => filters.every((f) => f(row)));
      if (single) return { data: result[0] ?? null, error: result[0] ? null : { message: "no rows" } };
      if (maybeSingle) return { data: result[0] ?? null, error: null };
      return { data: result, error: null };
    }

    // Typed loosely on purpose: this fixture stands in for Supabase's real
    // chainable + thenable PostgrestFilterBuilder, whose exact generic shape
    // isn't worth reproducing here.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const builder: any = {
      select() {
        return builder;
      },
      insert(rows: Row | Row[]) {
        mode = "insert";
        payload = rows;
        return builder;
      },
      update(patch: Row) {
        mode = "update";
        payload = patch;
        return builder;
      },
      delete() {
        mode = "delete";
        return builder;
      },
      eq(col: string, val: unknown) {
        filters.push((row) => row[col] === val);
        return builder;
      },
      in(col: string, vals: unknown[]) {
        filters.push((row) => vals.includes(row[col]));
        return builder;
      },
      order() {
        return builder;
      },
      limit() {
        return builder;
      },
      single() {
        single = true;
        return builder;
      },
      maybeSingle() {
        maybeSingle = true;
        return builder;
      },
      then(resolve: (value: { data: unknown; error: unknown }) => unknown, reject?: (reason: unknown) => unknown) {
        return Promise.resolve(exec()).then(resolve, reject);
      },
    };
    return builder;
  }

  return { from: (table: string) => builderFor(table) };
}

// Minimal-but-schema-shaped payload for whichever prompt is being run —
// empty arrays everywhere so every persist function's "nothing to insert"
// early return is exercised, except classification which always runs.
function defaultDataFor(systemPrompt: string): Record<string, unknown> {
  if (systemPrompt === prompts.CLASSIFIER_PROMPT) {
    return { document_family: "Marchés / Appels d'offres", document_type: "DCE", client_name: "", reasoning: "test" };
  }
  if (systemPrompt === prompts.SUMMARIZER_PROMPT) return { quick: [], detailed: [] };
  if (systemPrompt === prompts.OBLIGATION_EXTRACTOR_PROMPT || systemPrompt === prompts.RISK_ANALYZER_PROMPT) {
    return { alerts: [] };
  }
  if (systemPrompt === prompts.DEADLINE_EXTRACTOR_PROMPT) return { deadlines: [] };
  if (systemPrompt === prompts.TECHNICAL_REQUIREMENT_EXTRACTOR_PROMPT) return { requirements: [] };
  if (systemPrompt === prompts.FINANCIAL_EXTRACTOR_PROMPT) return { items: [] };
  if (systemPrompt === prompts.SCORING_EXTRACTOR_PROMPT) return { applicable: false, criteria: [] };
  return { items: [] };
}

const PROJECT_ID = "project-1";
const ORG_ID = "org-1";

function seedStore(overrides: Partial<Record<string, Row[]>> = {}) {
  return {
    projects: [{ id: PROJECT_ID, organization_id: ORG_ID, client_name: "" }],
    analyses: [],
    analysis_sections: [],
    alerts: [],
    deadlines: [],
    requirements: [],
    financial_items: [],
    scoring_criteria: [],
    checklist_items: [],
    ...overrides,
  } as Record<string, Row[]>;
}

beforeEach(() => {
  buildProjectCorpusMock.mockReset().mockResolvedValue({
    text: "=== RC.pdf — page 1 ===\ncontenu",
    documents: [{ id: "doc-1", fileName: "RC.pdf" }],
    pageCount: 1,
    truncated: false,
  });
  runStructuredTaskMock.mockReset().mockImplementation(({ systemPrompt }: { systemPrompt: string }) =>
    Promise.resolve({ ok: true, data: defaultDataFor(systemPrompt), attempts: 1 }),
  );
  createClientMock.mockReset();
});

describe("runAnalysis", () => {
  it("marks the analysis completed when every section succeeds", async () => {
    const store = seedStore();
    createClientMock.mockResolvedValue(createFakeSupabase(store));

    await runAnalysis(PROJECT_ID);

    expect(store.analyses).toHaveLength(1);
    expect(store.analyses[0].status).toBe("completed");
    expect(store.analyses[0].error_message).toBeNull();
    expect(store.projects[0].status).toBe("completed");
    expect(store.analysis_sections).toHaveLength(9);
    expect(store.analysis_sections.every((s) => s.status === "completed")).toBe(true);
  });

  it("degrades to partial_failure when exactly one of the nine sections fails, without failing the whole dossier", async () => {
    const store = seedStore();
    createClientMock.mockResolvedValue(createFakeSupabase(store));
    runStructuredTaskMock.mockImplementation(({ systemPrompt }: { systemPrompt: string }) => {
      if (systemPrompt === prompts.DEADLINE_EXTRACTOR_PROMPT) {
        return Promise.resolve({ ok: false, error: "schema_validation_failed", attempts: 3 });
      }
      return Promise.resolve({ ok: true, data: defaultDataFor(systemPrompt), attempts: 1 });
    });

    await runAnalysis(PROJECT_ID);

    expect(store.analyses[0].status).toBe("partial_failure");
    expect(store.analyses[0].error_message).toContain("deadlines");
    const failedSection = store.analysis_sections.find((s) => s.section_type === "deadlines");
    const okSection = store.analysis_sections.find((s) => s.section_type === "classification");
    expect(failedSection?.status).toBe("failed");
    expect(okSection?.status).toBe("completed");
  });

  it("marks the analysis failed when every section fails", async () => {
    const store = seedStore();
    createClientMock.mockResolvedValue(createFakeSupabase(store));
    runStructuredTaskMock.mockResolvedValue({ ok: false, error: "empty_structured_output", attempts: 3 });

    await runAnalysis(PROJECT_ID);

    expect(store.analyses[0].status).toBe("failed");
    expect(store.projects[0].status).toBe("failed");
  });

  it("fails cleanly, without calling the model at all, when no document text is available", async () => {
    const store = seedStore();
    createClientMock.mockResolvedValue(createFakeSupabase(store));
    buildProjectCorpusMock.mockResolvedValue({ text: "", documents: [], pageCount: 0, truncated: false });

    await runAnalysis(PROJECT_ID);

    expect(store.analyses[0].status).toBe("failed");
    expect(store.analyses[0].error_message).toBe("no_extracted_text");
    expect(runStructuredTaskMock).not.toHaveBeenCalled();
  });

  it("never starts a second analysis while one is already active — idempotence against a double click", async () => {
    const store = seedStore({
      analyses: [{ id: "existing", project_id: PROJECT_ID, organization_id: ORG_ID, status: "analyzing" }],
    });
    createClientMock.mockResolvedValue(createFakeSupabase(store));

    await runAnalysis(PROJECT_ID);

    expect(store.analyses).toHaveLength(1);
    expect(store.analyses[0].id).toBe("existing");
    expect(runStructuredTaskMock).not.toHaveBeenCalled();
  });

  it("fills in document_family/document_type from classification but never overwrites a client name the user already entered", async () => {
    const store = seedStore({ projects: [{ id: PROJECT_ID, organization_id: ORG_ID, client_name: "Client Existant" }] });
    createClientMock.mockResolvedValue(createFakeSupabase(store));
    runStructuredTaskMock.mockImplementation(({ systemPrompt }: { systemPrompt: string }) => {
      if (systemPrompt === prompts.CLASSIFIER_PROMPT) {
        return Promise.resolve({
          ok: true,
          data: { document_family: "Marchés / Appels d'offres", document_type: "DCE", client_name: "IA Client", reasoning: "x" },
          attempts: 1,
        });
      }
      return Promise.resolve({ ok: true, data: defaultDataFor(systemPrompt), attempts: 1 });
    });

    await runAnalysis(PROJECT_ID);

    expect(store.projects[0].client_name).toBe("Client Existant");
    expect(store.projects[0].document_family).toBe("Marchés / Appels d'offres");
    expect(store.projects[0].document_type).toBe("DCE");
  });
});
