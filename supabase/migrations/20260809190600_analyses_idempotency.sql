-- A double-click on "Lancer l'analyse" (or a retried background trigger)
-- must not start a second, costly analysis for the same project. The
-- application already checks for an in-flight analysis before inserting,
-- but that check-then-insert is not atomic under concurrent requests — this
-- partial unique index is the authoritative guard: only one analyses row per
-- project may be in an active (non-terminal) status at a time.
create unique index analyses_one_active_per_project
  on public.analyses (project_id)
  where status in ('queued', 'processing', 'extracting', 'analyzing', 'consolidating');
