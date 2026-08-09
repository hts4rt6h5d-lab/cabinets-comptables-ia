-- ============================================================================
-- analyses — one row per analysis run of a project. Kept separate from
-- projects so a re-analysis (e.g. after adding a document) has its own
-- history instead of overwriting the previous run.
-- ============================================================================
create table public.analyses (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  project_id uuid not null references public.projects (id) on delete cascade,
  status public.pipeline_status not null default 'queued',
  pages_total integer not null default 0,
  pages_processed integer not null default 0,
  error_message text,
  started_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index analyses_project_id_idx on public.analyses (project_id);
create index analyses_organization_id_idx on public.analyses (organization_id);

create trigger analyses_set_updated_at
  before update on public.analyses
  for each row execute function public.set_updated_at();

alter table public.analyses enable row level security;

create policy "analyses_select_own_org" on public.analyses
  for select to authenticated using (organization_id = public.current_organization_id());
create policy "analyses_insert_own_org" on public.analyses
  for insert to authenticated with check (organization_id = public.current_organization_id());
create policy "analyses_update_own_org" on public.analyses
  for update to authenticated
  using (organization_id = public.current_organization_id())
  with check (organization_id = public.current_organization_id());
create policy "analyses_delete_own_org" on public.analyses
  for delete to authenticated using (organization_id = public.current_organization_id());

-- ============================================================================
-- analysis_sections — one row per pipeline stage / prompt call within an
-- analysis run (classification, summary, obligations, deadlines, risks,
-- technical requirements, financial, scoring, checklist). Letting each
-- section fail independently is what makes "one bad page doesn't fail the
-- whole dossier" possible: a partial_failure analysis is one where some
-- sections are 'completed' and others are 'failed'.
-- ============================================================================
create table public.analysis_sections (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  analysis_id uuid not null references public.analyses (id) on delete cascade,
  section_type text not null check (section_type in (
    'classification', 'summary', 'obligations', 'deadlines', 'risks',
    'technical_requirements', 'financial', 'scoring', 'checklist', 'qa_index'
  )),
  status public.pipeline_status not null default 'queued',
  attempt_count integer not null default 0,
  raw_output jsonb,
  error_message text,
  started_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (analysis_id, section_type)
);

create index analysis_sections_analysis_id_idx on public.analysis_sections (analysis_id);
create index analysis_sections_organization_id_idx on public.analysis_sections (organization_id);

create trigger analysis_sections_set_updated_at
  before update on public.analysis_sections
  for each row execute function public.set_updated_at();

alter table public.analysis_sections enable row level security;

create policy "analysis_sections_select_own_org" on public.analysis_sections
  for select to authenticated using (organization_id = public.current_organization_id());
create policy "analysis_sections_insert_own_org" on public.analysis_sections
  for insert to authenticated with check (organization_id = public.current_organization_id());
create policy "analysis_sections_update_own_org" on public.analysis_sections
  for update to authenticated
  using (organization_id = public.current_organization_id())
  with check (organization_id = public.current_organization_id());
create policy "analysis_sections_delete_own_org" on public.analysis_sections
  for delete to authenticated using (organization_id = public.current_organization_id());
