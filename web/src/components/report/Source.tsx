import Link from "next/link";

// Principe 3 — toute réponse importante cite sa source, et la citation est
// toujours rendue en monospace : un nom de fichier, une page, une ligne ou
// un numéro d'écriture sont des références vérifiables, pas de la prose. Le
// monospace les rend repérables d'un coup d'œil et alignées les unes sous
// les autres.
//
// Principe 10 — `formatSourceLabel` / `isCitable` (lib/report/source.ts)
// garantissent en amont qu'aucune page n'est inventée : sans identifiant de
// document ET numéro de page, la source s'affiche en texte simple plutôt
// que de pointer vers un lien qui n'existe pas.
export function Source({ label, className }: { label: string; className?: string }) {
  return (
    <span className={`font-mono text-[11.5px] leading-tight break-all text-neutral-600 ${className ?? ""}`}>
      {label}
    </span>
  );
}

export function SourceLink({
  projectId,
  documentId,
  page,
  label,
  backHref,
}: {
  projectId: string;
  documentId: string | null;
  page: number | null;
  label: string;
  backHref: string;
}) {
  if (!documentId || page === null) {
    return <Source label={label} />;
  }
  return (
    <Link
      href={`/dossiers/${projectId}/lecteur/${documentId}?page=${page}&back=${encodeURIComponent(backHref)}`}
      className="ml-auto inline-flex h-10 flex-none items-center rounded-md border border-line-strong bg-surface px-3.5 font-heading text-[13px] font-medium text-neutral-700 transition-colors hover:border-accent hover:text-accent-700"
    >
      Voir dans le document
    </Link>
  );
}
