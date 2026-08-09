-- ============================================================================
-- conversations / messages — the "Demander à l'IA" assistant, scoped to one
-- project so questions can only be answered from that project's documents.
-- ============================================================================
create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  project_id uuid not null references public.projects (id) on delete cascade,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create index conversations_project_id_idx on public.conversations (project_id);
create index conversations_organization_id_idx on public.conversations (organization_id);

alter table public.conversations enable row level security;
create policy "conversations_select_own_org" on public.conversations
  for select to authenticated using (organization_id = public.current_organization_id());
create policy "conversations_insert_own_org" on public.conversations
  for insert to authenticated with check (organization_id = public.current_organization_id());
create policy "conversations_delete_own_org" on public.conversations
  for delete to authenticated using (organization_id = public.current_organization_id());

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  confidence public.confidence_level,
  source_document_id uuid references public.documents (id) on delete set null,
  source_page integer,
  created_at timestamptz not null default now()
);

create index messages_conversation_id_idx on public.messages (conversation_id);
create index messages_organization_id_idx on public.messages (organization_id);

alter table public.messages enable row level security;
create policy "messages_select_own_org" on public.messages
  for select to authenticated using (organization_id = public.current_organization_id());
create policy "messages_insert_own_org" on public.messages
  for insert to authenticated with check (organization_id = public.current_organization_id());

-- ============================================================================
-- audit_events — append-only trail for anything security- or privacy-
-- relevant (document deletion, project deletion, member role changes, ...).
-- No update/delete policy at all: audit rows are immutable from the API: even
-- an org owner can only create new ones, never edit or remove history.
-- ============================================================================
create table public.audit_events (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  actor_id uuid references public.profiles (id) on delete set null,
  event_type text not null,
  target_table text,
  target_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index audit_events_organization_id_idx on public.audit_events (organization_id);

alter table public.audit_events enable row level security;
create policy "audit_events_select_own_org" on public.audit_events
  for select to authenticated using (organization_id = public.current_organization_id());
create policy "audit_events_insert_own_org" on public.audit_events
  for insert to authenticated with check (organization_id = public.current_organization_id());
