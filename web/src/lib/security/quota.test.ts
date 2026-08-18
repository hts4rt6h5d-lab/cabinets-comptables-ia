import { describe, expect, it } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import { getQuotaStatus } from "./quota";

interface AnalysisRow {
  organization_id: string;
  created_at: string;
}

function fakeSupabase(quotaLimit: number, analyses: AnalysisRow[]) {
  return {
    from(table: string) {
      if (table === "organizations") {
        return {
          select: () => ({
            eq: () => ({
              single: () => Promise.resolve({ data: { monthly_analysis_quota: quotaLimit } }),
            }),
          }),
        };
      }
      if (table === "analyses") {
        const builder = {
          _org: null as string | null,
          _since: null as string | null,
          select() {
            return builder;
          },
          eq(_column: string, value: string) {
            builder._org = value;
            return builder;
          },
          gte(_column: string, value: string) {
            builder._since = value;
            return builder;
          },
          then(resolve: (value: { count: number }) => void) {
            const count = analyses.filter(
              (a) => a.organization_id === builder._org && a.created_at >= (builder._since ?? ""),
            ).length;
            resolve({ count });
          },
        };
        return builder;
      }
      throw new Error(`unexpected table ${table}`);
    },
  } as unknown as SupabaseClient<Database>;
}

describe("getQuotaStatus", () => {
  it("allows analysis when usage is under the limit", async () => {
    const supabase = fakeSupabase(100, [{ organization_id: "org-1", created_at: new Date().toISOString() }]);
    const status = await getQuotaStatus(supabase, "org-1");
    expect(status).toEqual({ used: 1, limit: 100, remaining: 99, allowed: true });
  });

  it("blocks analysis once the monthly limit is reached", async () => {
    const now = new Date().toISOString();
    const supabase = fakeSupabase(
      2,
      Array.from({ length: 2 }, () => ({ organization_id: "org-1", created_at: now })),
    );
    const status = await getQuotaStatus(supabase, "org-1");
    expect(status.allowed).toBe(false);
    expect(status.remaining).toBe(0);
  });

  it("never counts another organization's analyses toward this org's quota", async () => {
    const now = new Date().toISOString();
    const supabase = fakeSupabase(100, [
      { organization_id: "org-B", created_at: now },
      { organization_id: "org-B", created_at: now },
    ]);
    const status = await getQuotaStatus(supabase, "org-A");
    expect(status.used).toBe(0);
  });

  it("does not count last month's analyses toward this month's usage", async () => {
    const lastMonth = new Date();
    lastMonth.setMonth(lastMonth.getMonth() - 1);
    const supabase = fakeSupabase(100, [{ organization_id: "org-1", created_at: lastMonth.toISOString() }]);
    const status = await getQuotaStatus(supabase, "org-1");
    expect(status.used).toBe(0);
  });
});
