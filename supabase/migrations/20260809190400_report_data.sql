-- Internal codes for the three-tier trust model the brief requires everywhere
-- an AI-extracted fact is shown: CONFIRMÉ / À VÉRIFIER / NON TROUVÉ. Kept as
-- ASCII codes in the schema; the UI layer maps them to the French labels.
create type public.confidence_level as enum ('confirmed', 'to_verify', 'not_found');
create type public.alert_level as enum ('critical', 'important', 'information');
create type public.requirement_importance as enum ('essential', 'important', 'standard');

-- Shared source-citation columns (source_document_id/source_page/source_section)
-- are repeated on each table below rather than factored into a parent table:
-- every one of these rows is a distinct extracted fact that must carry its
-- own proof, and a shared table would force nullable columns everywhere for
-- little benefit at this size.

create table public.alerts (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  project_id uuid not null references public.projects (id) on delete cascade,
  analysis_id uuid references public.analyses (id) on delete set null,
  level public.alert_level not null,
  title text not null,
  explanation text not null,
  consequence text,
  recommended_action text,
  confidence public.confidence_level not null default 'confirmed',
  source_document_id uuid references public.documents (id) on delete set null,
  source_page integer,
  source_section text,
  created_at timestamptz not null default now()
);

create index alerts_project_id_idx on public.alerts (project_id);
create index alerts_organization_id_idx on public.alerts (organization_id);

alter table public.alerts enable row level security;
create policy "alerts_select_own_org" on public.alerts
  for select to authenticated using (organization_id = public.current_organization_id());
create policy "alerts_insert_own_org" on public.alerts
  for insert to authenticated with check (organization_id = public.current_organization_id());
create policy "alerts_update_own_org" on public.alerts
  for update to authenticated
  using (organization_id = public.current_organization_id())
  with check (organization_id = public.current_organization_id());
create policy "alerts_delete_own_org" on public.alerts
  for delete to authenticated using (organization_id = public.current_organization_id());

create table public.deadlines (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  project_id uuid not null references public.projects (id) on delete cascade,
  analysis_id uuid references public.analyses (id) on delete set null,
  title text not null,
  event_at timestamptz not null,
  note text,
  confidence public.confidence_level not null default 'confirmed',
  source_document_id uuid references public.documents (id) on delete set null,
  source_page integer,
  added_to_calendar boolean not null default false,
  created_at timestamptz not null default now()
);

create index deadlines_project_id_idx on public.deadlines (project_id);
create index deadlines_organization_id_idx on public.deadlines (organization_id);

alter table public.deadlines enable row level security;
create policy "deadlines_select_own_org" on public.deadlines
  for select to authenticated using (organization_id = public.current_organization_id());
create policy "deadlines_insert_own_org" on public.deadlines
  for insert to authenticated with check (organization_id = public.current_organization_id());
create policy "deadlines_update_own_org" on public.deadlines
  for update to authenticated
  using (organization_id = public.current_organization_id())
  with check (organization_id = public.current_organization_id());
create policy "deadlines_delete_own_org" on public.deadlines
  for delete to authenticated using (organization_id = public.current_organization_id());

create table public.requirements (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  project_id uuid not null references public.projects (id) on delete cascade,
  analysis_id uuid references public.analyses (id) on delete set null,
  category text not null,
  importance public.requirement_importance not null default 'standard',
  description text not null,
  confidence public.confidence_level not null default 'confirmed',
  source_document_id uuid references public.documents (id) on delete set null,
  source_page integer,
  created_at timestamptz not null default now()
);

create index requirements_project_id_idx on public.requirements (project_id);
create index requirements_organization_id_idx on public.requirements (organization_id);

alter table public.requirements enable row level security;
create policy "requirements_select_own_org" on public.requirements
  for select to authenticated using (organization_id = public.current_organization_id());
create policy "requirements_insert_own_org" on public.requirements
  for insert to authenticated with check (organization_id = public.current_organization_id());
create policy "requirements_update_own_org" on public.requirements
  for update to authenticated
  using (organization_id = public.current_organization_id())
  with check (organization_id = public.current_organization_id());
create policy "requirements_delete_own_org" on public.requirements
  for delete to authenticated using (organization_id = public.current_organization_id());

-- checklist_items — the only report_data table users can freely edit (check,
-- uncheck, add, rename, delete), so created_by/analysis_id are nullable: an
-- item can be AI-generated (analysis_id set, created_by null) or user-added
-- (analysis_id null, created_by set).
create table public.checklist_items (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  project_id uuid not null references public.projects (id) on delete cascade,
  analysis_id uuid references public.analyses (id) on delete set null,
  label text not null check (char_length(trim(label)) > 0),
  source_document_id uuid references public.documents (id) on delete set null,
  source_page integer,
  is_checked boolean not null default false,
  checked_by uuid references public.profiles (id) on delete set null,
  checked_at timestamptz,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index checklist_items_project_id_idx on public.checklist_items (project_id);
create index checklist_items_organization_id_idx on public.checklist_items (organization_id);

create trigger checklist_items_set_updated_at
  before update on public.checklist_items
  for each row execute function public.set_updated_at();

alter table public.checklist_items enable row level security;
create policy "checklist_items_select_own_org" on public.checklist_items
  for select to authenticated using (organization_id = public.current_organization_id());
create policy "checklist_items_insert_own_org" on public.checklist_items
  for insert to authenticated with check (organization_id = public.current_organization_id());
create policy "checklist_items_update_own_org" on public.checklist_items
  for update to authenticated
  using (organization_id = public.current_organization_id())
  with check (organization_id = public.current_organization_id());
create policy "checklist_items_delete_own_org" on public.checklist_items
  for delete to authenticated using (organization_id = public.current_organization_id());

create table public.financial_items (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  project_id uuid not null references public.projects (id) on delete cascade,
  analysis_id uuid references public.analyses (id) on delete set null,
  label text not null,
  value_text text,
  confidence public.confidence_level not null default 'not_found',
  source_document_id uuid references public.documents (id) on delete set null,
  source_page integer,
  created_at timestamptz not null default now()
);

create index financial_items_project_id_idx on public.financial_items (project_id);
create index financial_items_organization_id_idx on public.financial_items (organization_id);

alter table public.financial_items enable row level security;
create policy "financial_items_select_own_org" on public.financial_items
  for select to authenticated using (organization_id = public.current_organization_id());
create policy "financial_items_insert_own_org" on public.financial_items
  for insert to authenticated with check (organization_id = public.current_organization_id());
create policy "financial_items_update_own_org" on public.financial_items
  for update to authenticated
  using (organization_id = public.current_organization_id())
  with check (organization_id = public.current_organization_id());
create policy "financial_items_delete_own_org" on public.financial_items
  for delete to authenticated using (organization_id = public.current_organization_id());

create table public.scoring_criteria (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  project_id uuid not null references public.projects (id) on delete cascade,
  analysis_id uuid references public.analyses (id) on delete set null,
  label text not null,
  weight_percent numeric(5, 2) not null check (weight_percent >= 0 and weight_percent <= 100),
  note text,
  source_document_id uuid references public.documents (id) on delete set null,
  source_page integer,
  created_at timestamptz not null default now()
);

create index scoring_criteria_project_id_idx on public.scoring_criteria (project_id);
create index scoring_criteria_organization_id_idx on public.scoring_criteria (organization_id);

alter table public.scoring_criteria enable row level security;
create policy "scoring_criteria_select_own_org" on public.scoring_criteria
  for select to authenticated using (organization_id = public.current_organization_id());
create policy "scoring_criteria_insert_own_org" on public.scoring_criteria
  for insert to authenticated with check (organization_id = public.current_organization_id());
create policy "scoring_criteria_update_own_org" on public.scoring_criteria
  for update to authenticated
  using (organization_id = public.current_organization_id())
  with check (organization_id = public.current_organization_id());
create policy "scoring_criteria_delete_own_org" on public.scoring_criteria
  for delete to authenticated using (organization_id = public.current_organization_id());
