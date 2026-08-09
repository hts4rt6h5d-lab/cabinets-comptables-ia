-- Shared lifecycle used by analyses (authoritative) and projects (denormalized
-- mirror of the latest analysis, so list views don't need a join).
create type public.pipeline_status as enum (
  'uploaded', 'queued', 'processing', 'extracting', 'analyzing',
  'consolidating', 'completed', 'partial_failure', 'failed'
);

create type public.document_status as enum (
  'uploaded', 'validated', 'extracting', 'extracted', 'ocr_required', 'failed'
);

-- ============================================================================
-- projects — a "dossier" (e.g. one tender or one building permit) grouping
-- the documents analyzed together.
-- ============================================================================
create table public.projects (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  name text not null check (char_length(trim(name)) > 0),
  client_name text not null default '',
  document_family text,
  document_type text,
  status public.pipeline_status not null default 'uploaded',
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index projects_organization_id_idx on public.projects (organization_id);

create trigger projects_set_updated_at
  before update on public.projects
  for each row execute function public.set_updated_at();

alter table public.projects enable row level security;

create policy "projects_select_own_org" on public.projects
  for select to authenticated using (organization_id = public.current_organization_id());
create policy "projects_insert_own_org" on public.projects
  for insert to authenticated with check (organization_id = public.current_organization_id());
create policy "projects_update_own_org" on public.projects
  for update to authenticated
  using (organization_id = public.current_organization_id())
  with check (organization_id = public.current_organization_id());
create policy "projects_delete_own_org" on public.projects
  for delete to authenticated using (organization_id = public.current_organization_id());

-- ============================================================================
-- documents — one uploaded PDF/image. organization_id is denormalized from
-- the parent project purely so its RLS policy doesn't need a join.
-- ============================================================================
create table public.documents (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  project_id uuid not null references public.projects (id) on delete cascade,
  file_name text not null,
  storage_path text not null unique,
  mime_type text not null,
  byte_size bigint not null check (byte_size > 0),
  checksum text,
  page_count integer check (page_count > 0),
  doc_type text,
  status public.document_status not null default 'uploaded',
  error_message text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index documents_project_id_idx on public.documents (project_id);
create index documents_organization_id_idx on public.documents (organization_id);

create trigger documents_set_updated_at
  before update on public.documents
  for each row execute function public.set_updated_at();

alter table public.documents enable row level security;

create policy "documents_select_own_org" on public.documents
  for select to authenticated using (organization_id = public.current_organization_id());
create policy "documents_insert_own_org" on public.documents
  for insert to authenticated with check (organization_id = public.current_organization_id());
create policy "documents_update_own_org" on public.documents
  for update to authenticated
  using (organization_id = public.current_organization_id())
  with check (organization_id = public.current_organization_id());
create policy "documents_delete_own_org" on public.documents
  for delete to authenticated using (organization_id = public.current_organization_id());

-- ============================================================================
-- document_pages — extracted text per page. This is what the AI pipeline
-- reads and what the sourced PDF viewer highlights; it's the join between a
-- citation ("RC.pdf — page 11") and the actual text that justified it.
-- ============================================================================
create table public.document_pages (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  document_id uuid not null references public.documents (id) on delete cascade,
  page_number integer not null check (page_number > 0),
  raw_text text not null default '',
  char_count integer not null default 0,
  requires_ocr boolean not null default false,
  created_at timestamptz not null default now(),
  unique (document_id, page_number)
);

create index document_pages_document_id_idx on public.document_pages (document_id);
create index document_pages_organization_id_idx on public.document_pages (organization_id);

alter table public.document_pages enable row level security;

create policy "document_pages_select_own_org" on public.document_pages
  for select to authenticated using (organization_id = public.current_organization_id());
create policy "document_pages_insert_own_org" on public.document_pages
  for insert to authenticated with check (organization_id = public.current_organization_id());
create policy "document_pages_update_own_org" on public.document_pages
  for update to authenticated
  using (organization_id = public.current_organization_id())
  with check (organization_id = public.current_organization_id());
create policy "document_pages_delete_own_org" on public.document_pages
  for delete to authenticated using (organization_id = public.current_organization_id());
