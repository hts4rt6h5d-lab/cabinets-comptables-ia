-- ============================================================================
-- organizations — one row per tenant company (e.g. "BâtiVert Rénovation").
-- ============================================================================
create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) > 0),
  siret text,
  document_retention_months integer not null default 24 check (document_retention_months > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger organizations_set_updated_at
  before update on public.organizations
  for each row execute function public.set_updated_at();

alter table public.organizations enable row level security;

-- ============================================================================
-- profiles — one row per auth.users member, always attached to one org.
-- role: 'owner' (created the org), 'admin', 'member'.
-- ============================================================================
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  organization_id uuid not null references public.organizations (id) on delete cascade,
  first_name text not null default '',
  last_name text not null default '',
  job_title text not null default '',
  email text not null,
  role text not null default 'member' check (role in ('owner', 'admin', 'member')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index profiles_organization_id_idx on public.profiles (organization_id);

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

alter table public.profiles enable row level security;

-- ----------------------------------------------------------------------------
-- current_organization_id() — the single source of truth every other table's
-- RLS policy calls to scope rows to the caller's tenant. security definer so
-- it can read public.profiles regardless of that table's own RLS policies
-- (avoids recursive policy evaluation); search_path is pinned to block
-- search-path hijacking.
-- ----------------------------------------------------------------------------
create or replace function public.current_organization_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select organization_id from public.profiles where id = auth.uid()
$$;

create or replace function public.current_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid()
$$;

-- organizations: members can read their own org; only owner/admin can update it.
-- No direct insert/delete policy for authenticated users — organizations are
-- created exclusively by the handle_new_user trigger below (security definer,
-- bypasses RLS as the table owner), and deleted only via a service-role
-- account-deletion flow (Étape 10).
create policy "organizations_select_own" on public.organizations
  for select to authenticated
  using (id = public.current_organization_id());

create policy "organizations_update_own_admin" on public.organizations
  for update to authenticated
  using (id = public.current_organization_id() and public.current_role() in ('owner', 'admin'))
  with check (id = public.current_organization_id() and public.current_role() in ('owner', 'admin'));

-- profiles: members can see every profile in their org (for the "Utilisateurs"
-- screen), but can only edit their own row. No client-side insert/delete —
-- membership is managed by the signup trigger and, later, an invite flow.
create policy "profiles_select_own_org" on public.profiles
  for select to authenticated
  using (organization_id = public.current_organization_id());

create policy "profiles_update_self" on public.profiles
  for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid() and organization_id = public.current_organization_id());

-- ----------------------------------------------------------------------------
-- handle_new_user — fires after Supabase Auth creates a row in auth.users.
-- Reads the sign-up metadata passed via supabase.auth.signUp({ options: { data } })
-- to create the member's organization and profile in one transaction. Runs as
-- security definer (owner of the tables) so it can insert before the new user
-- has any profile — i.e. before current_organization_id() would resolve.
-- ----------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  new_org_id uuid;
begin
  insert into public.organizations (name)
  values (coalesce(nullif(trim(new.raw_user_meta_data->>'company_name'), ''), 'Organisation sans nom'))
  returning id into new_org_id;

  insert into public.profiles (id, organization_id, first_name, last_name, job_title, email, role)
  values (
    new.id,
    new_org_id,
    coalesce(new.raw_user_meta_data->>'first_name', ''),
    coalesce(new.raw_user_meta_data->>'last_name', ''),
    coalesce(new.raw_user_meta_data->>'job_title', ''),
    new.email,
    'owner'
  );

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
