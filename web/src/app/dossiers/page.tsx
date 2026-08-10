import Link from "next/link";
import { logout } from "@/app/actions/auth";
import { requireUser } from "@/lib/dal";
import { PIPELINE_STATUS_LABELS } from "@/lib/report/status-labels";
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
  const { data: projects } = await supabase
    .from("projects")
    .select("id, name, client_name, status")
    .order("created_at", { ascending: false })
    .limit(PROJECT_LIST_LIMIT);

  return (
    <div className="mx-auto w-full max-w-[720px] px-4 py-6">
      <div className="mb-6 flex items-center justify-between gap-4">
        <div>
          <div className="text-xs tracking-[0.08em] text-neutral-600 uppercase">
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
        className="mb-6 flex h-14 w-full items-center justify-center rounded-xl border border-accent bg-accent/14 font-heading text-[15px] font-semibold text-accent-200 transition-colors hover:bg-accent/22"
      >
        + Nouveau dossier
      </Link>

      <div className="grid gap-2.5">
        {(projects ?? []).map((project) => (
          <Link
            key={project.id}
            href={`/dossiers/${project.id}`}
            className="block rounded-xl border border-line bg-surface px-4 py-3.5"
          >
            <div className="text-sm font-medium">{project.name}</div>
            <div className="mt-0.5 text-xs text-neutral-600">
              {project.client_name || "Sans client renseigné"} · {PIPELINE_STATUS_LABELS[project.status]}
            </div>
          </Link>
        ))}
        {(projects ?? []).length === 0 ? (
          <p className="text-center text-sm text-neutral-600">
            Aucun dossier pour l&apos;instant.
          </p>
        ) : null}
      </div>
    </div>
  );
}
