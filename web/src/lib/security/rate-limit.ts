import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";

export interface RateLimitOptions {
  max: number;
  windowSeconds: number;
}

export interface RateLimitResult {
  allowed: boolean;
}

// A simple Postgres-backed sliding-window limiter, scoped per organization
// and per action (upload_document, start_analysis, ask_question, ...) —
// deliberately not an external rate-limiting service, per the brief's "never
// activate a paid service without being asked". Not perfectly race-free
// under extreme concurrency (count-then-insert), but that's an acceptable
// trade-off for an abuse guard rather than a hard billing limit.
export async function checkRateLimit(
  supabase: SupabaseClient<Database>,
  organizationId: string,
  action: string,
  options: RateLimitOptions,
): Promise<RateLimitResult> {
  const windowStart = new Date(Date.now() - options.windowSeconds * 1000).toISOString();

  const { count } = await supabase
    .from("rate_limit_events")
    .select("id", { count: "exact", head: true })
    .eq("organization_id", organizationId)
    .eq("action", action)
    .gte("created_at", windowStart);

  if ((count ?? 0) >= options.max) {
    return { allowed: false };
  }

  await supabase.from("rate_limit_events").insert({ organization_id: organizationId, action });
  return { allowed: true };
}
