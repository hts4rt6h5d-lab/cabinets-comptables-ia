import { describe, expect, it } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import { checkRateLimit } from "./rate-limit";

interface Row {
  organization_id: string;
  action: string;
  created_at: string;
}

function fakeSupabase(rows: Row[]) {
  const inserted: Row[] = [];
  const builder = {
    _org: null as string | null,
    _action: null as string | null,
    _since: null as string | null,
    select() {
      return builder;
    },
    eq(column: string, value: string) {
      if (column === "organization_id") builder._org = value;
      if (column === "action") builder._action = value;
      return builder;
    },
    gte(_column: string, value: string) {
      builder._since = value;
      return builder;
    },
    then(resolve: (value: { count: number }) => void) {
      const matching = rows.filter(
        (r) => r.organization_id === builder._org && r.action === builder._action && r.created_at >= (builder._since ?? ""),
      );
      resolve({ count: matching.length });
    },
    insert(row: { organization_id: string; action: string }) {
      inserted.push({ ...row, created_at: new Date().toISOString() });
      return Promise.resolve({ error: null });
    },
  };
  return {
    client: { from: () => builder } as unknown as SupabaseClient<Database>,
    inserted,
  };
}

describe("checkRateLimit", () => {
  it("allows and records the first attempt", async () => {
    const { client, inserted } = fakeSupabase([]);
    const result = await checkRateLimit(client, "org-1", "ask_question", { max: 3, windowSeconds: 60 });
    expect(result.allowed).toBe(true);
    expect(inserted).toHaveLength(1);
  });

  it("blocks once the limit within the window is reached, without recording another attempt", async () => {
    const now = new Date().toISOString();
    const { client, inserted } = fakeSupabase([
      { organization_id: "org-1", action: "ask_question", created_at: now },
      { organization_id: "org-1", action: "ask_question", created_at: now },
      { organization_id: "org-1", action: "ask_question", created_at: now },
    ]);
    const result = await checkRateLimit(client, "org-1", "ask_question", { max: 3, windowSeconds: 60 });
    expect(result.allowed).toBe(false);
    expect(inserted).toHaveLength(0);
  });

  it("scopes independently per organization — org B's volume never blocks org A", async () => {
    const now = new Date().toISOString();
    const { client } = fakeSupabase([
      { organization_id: "org-B", action: "ask_question", created_at: now },
      { organization_id: "org-B", action: "ask_question", created_at: now },
      { organization_id: "org-B", action: "ask_question", created_at: now },
    ]);
    const result = await checkRateLimit(client, "org-A", "ask_question", { max: 3, windowSeconds: 60 });
    expect(result.allowed).toBe(true);
  });

  it("scopes independently per action — hitting the upload limit never blocks a question", async () => {
    const now = new Date().toISOString();
    const { client } = fakeSupabase([
      { organization_id: "org-1", action: "upload_document", created_at: now },
      { organization_id: "org-1", action: "upload_document", created_at: now },
      { organization_id: "org-1", action: "upload_document", created_at: now },
    ]);
    const result = await checkRateLimit(client, "org-1", "ask_question", { max: 3, windowSeconds: 60 });
    expect(result.allowed).toBe(true);
  });
});
