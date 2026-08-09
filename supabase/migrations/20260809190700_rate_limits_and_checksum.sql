-- ============================================================================
-- rate_limit_events — a minimal sliding-window rate limiter backed by
-- Postgres rather than an external service (no paid add-on without being
-- asked). One row per attempted action; checkRateLimit() counts rows in the
-- current window for (organization_id, action) and only inserts when under
-- the limit. Insert-only from the API: nothing ever needs to update or
-- delete a rate-limit row.
-- ============================================================================
create table public.rate_limit_events (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  action text not null,
  created_at timestamptz not null default now()
);

create index rate_limit_events_org_action_idx on public.rate_limit_events (organization_id, action, created_at);

alter table public.rate_limit_events enable row level security;
create policy "rate_limit_events_select_own_org" on public.rate_limit_events
  for select to authenticated using (organization_id = public.current_organization_id());
create policy "rate_limit_events_insert_own_org" on public.rate_limit_events
  for insert to authenticated with check (organization_id = public.current_organization_id());

-- ============================================================================
-- documents.checksum idempotency — the same file (by content, not filename)
-- must not be importable twice into the same project. NULLs (documents
-- inserted before this migration, if any) are never considered equal to one
-- another by a plain unique index, so this only constrains checksummed rows.
-- ============================================================================
create unique index documents_project_checksum_idx on public.documents (project_id, checksum);
