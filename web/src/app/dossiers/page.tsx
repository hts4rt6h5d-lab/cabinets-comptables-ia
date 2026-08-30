import Link from "next/link";
import { logout } from "@/app/actions/auth";
import { requireUser } from "@/lib/dal";
import { AI_DISCLAIMER } from "@/lib/report/copy";
import { PIPELINE_STATUS_LABELS } from "@/lib/report/status-labels";
import { getQuotaStatus } from "@/lib/security/quota";
import { createClient } from "@/lib/supabase/server";

// A simplified list rather than the design's full "Accueil" (recent alerts,
// nav shell) — every dossier links to its own page, which does carry the
// real report/alerts/checklist once analyzed. Capped at 50 most recent
// dossiers: a real "load more" / pagination control is not yet built for
// organizations with a long history.
const PROJECT_LIST_LIMIT = 50;

export default async function DossiersPage() {
  const { profile, organization } = await requireUser();
  const supabase = await createClient();
  const [{ data: projects }, quota] = await Promise.all([
    supabase
      .from("projects")
      .select("id, name, client_name, status")
      .order("created_at", { ascending: false })
      .limit(PROJECT_LIST_LIMIT),
    getQuotaStatus(supabase, organization.id),
  ]);

  return (
    <div className="mx-auto w-full max-w-[720px] px-4 py-6">
      <div className="mb-6 flex items-center justify-between gap-4">
        <div>
          <div className="text-xs tracking-[0.08em] text-neutral-500 uppercase">
            {organization.name}
          </div>
          <h2 className="text-[24px]">Bonjour {profile.firstName || profile.email}</h2>
        </div>
        <form action={logout}>
          <button
            type="submit"
            className="h-10 cursor-pointer rounded-md border border-crit-line bg-crit/10 px-3 font-heading text-xs font-medium text-crit transition-colors hover:bg-crit/16"
          >
            Déconnexion
          </button>
        </form>
      </div>

      <Link
        href="/dossiers/nouveau"
        className="mb-3 flex h-14 w-full items-center justify-center rounded-xl border border-accent bg-accent font-heading text-[15px] font-semibold text-white transition-colors hover:bg-accent-700"
      >
        + Nouveau dossier
      </Link>

      <p className="mb-6 text-[13px] leading-relaxed text-neutral-500">{AI_DISCLAIMER}</p>

      <div className="mb-6 flex items-center gap-3">
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-2">
          <div
            className={`h-full rounded-full ${quota.remaining === 0 ? "bg-crit" : "bg-neutral-700"}`}
            style={{ width: `${Math.min(100, Math.round((quota.used / quota.limit) * 100))}%` }}
          />
        </div>
        <span className="text-xs whitespace-nowrap text-neutral-600">
          {quota.remaining} / {quota.limit} analyses restantes ce mois-ci
        </span>
      </div>

      <div className="grid gap-2.5">
        {(projects ?? []).map((project) => (
          <Link
            key={project.id}
            href={`/dossiers/${project.id}`}
            className="block rounded-xl border border-line bg-surface px-4 py-3.5"
          >
            <div className="text-sm font-medium">{project.name}</div>
            <div className="mt-0.5 text-xs text-neutral-500">
              {project.client_name || "Sans client renseigné"} · {PIPELINE_STATUS_LABELS[project.status]}
            </div>
          </Link>
        ))}
        {(projects ?? []).length === 0 ? (
          <p className="text-center text-sm text-neutral-500">
            Aucun dossier pour l&apos;instant.
          </p>
        ) : null}
      </div>
    </div>
  );
}
