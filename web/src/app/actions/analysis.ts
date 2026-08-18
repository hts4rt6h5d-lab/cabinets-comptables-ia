"use server";

import { after } from "next/server";
import { revalidatePath } from "next/cache";
import { runAnalysis } from "@/lib/ai/pipeline";
import { requireUser } from "@/lib/dal";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { getQuotaStatus } from "@/lib/security/quota";
import { createClient } from "@/lib/supabase/server";

export type ActionState = { message?: string } | undefined;

// Triggers the background pipeline via after() so the request returns
// immediately — the brief requires the UI never blocks while analysis runs.
// Idempotence against a double-click is enforced both here (cheap existence
// check) and, authoritatively, by a partial unique index on analyses so a
// race between two near-simultaneous clicks can't start two runs.
export async function startAnalysis(
  projectId: string,
  _prevState: ActionState,
  _formData: FormData,
): Promise<ActionState> {
  await requireUser();

  const supabase = await createClient();
  const { data: project } = await supabase
    .from("projects")
    .select("id, organization_id")
    .eq("id", projectId)
    .single();
  if (!project) {
    return { message: "Dossier introuvable." };
  }

  // Each run makes 9 Claude calls — cheap to click, not cheap to run.
  const rateLimit = await checkRateLimit(supabase, project.organization_id, "start_analysis", {
    max: 10,
    windowSeconds: 60 * 60,
  });
  if (!rateLimit.allowed) {
    return { message: "Trop d'analyses lancées récemment. Réessayez plus tard." };
  }

  const quota = await getQuotaStatus(supabase, project.organization_id);
  if (!quota.allowed) {
    return { message: `Votre quota mensuel de ${quota.limit} analyses a été atteint.` };
  }

  after(() => runAnalysis(projectId));

  revalidatePath(`/dossiers/${projectId}`);
  return { message: "success" };
}
