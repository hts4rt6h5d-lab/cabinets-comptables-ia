import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";

export interface QuotaStatus {
  used: number;
  limit: number;
  remaining: number;
  allowed: boolean;
}

function startOfCurrentMonthIso(now: Date = new Date()): string {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString();
}

// One full dossier analysis = one use. Counted from `analyses` (the
// authoritative table, not the denormalized `projects.status` mirror) so a
// re-analysis of the same dossier correctly counts again — server-enforced,
// tied to the organization, not something a client can spoof by clearing
// local storage or switching browsers.
export async function getQuotaStatus(
  supabase: SupabaseClient<Database>,
  organizationId: string,
): Promise<QuotaStatus> {
  const { data: organization } = await supabase
    .from("organizations")
    .select("monthly_analysis_quota")
    .eq("id", organizationId)
    .single();
  const limit = organization?.monthly_analysis_quota ?? 100;

  const { count } = await supabase
    .from("analyses")
    .select("id", { count: "exact", head: true })
    .eq("organization_id", organizationId)
    .gte("created_at", startOfCurrentMonthIso());

  const used = count ?? 0;
  return { used, limit, remaining: Math.max(0, limit - used), allowed: used < limit };
}
