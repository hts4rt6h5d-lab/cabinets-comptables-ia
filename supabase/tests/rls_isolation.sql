-- Multi-tenant isolation test for the RLS policies defined in
-- supabase/migrations/. Portable to any Supabase Postgres (local or
-- hosted): it only relies on auth.users / auth.uid(), never on
-- sandbox-specific shims. Run inside a transaction that is always rolled
-- back, so it never leaves test data behind.
--
--   cat supabase/tests/rls_isolation.sql | psql <connection-string>
--
-- Every check either passes silently or RAISES EXCEPTION, so a clean run
-- with no output beyond NOTICEs is a pass.

begin;

do $$
declare
  user_a uuid := gen_random_uuid();
  user_b uuid := gen_random_uuid();
  org_a uuid;
  org_b uuid;
  project_a uuid;
  project_b uuid;
  visible_count int;
  visible_org_id uuid;
begin
  -- Arrange: two independent sign-ups, each carrying the sign-up metadata
  -- the real supabase.auth.signUp() call passes through
  -- options.data — this is what on_auth_user_created reads.
  insert into auth.users (id, email, raw_user_meta_data) values
    (user_a, 'a@org-a.test', jsonb_build_object('company_name', 'Org A', 'first_name', 'Alice', 'last_name', 'A', 'job_title', 'Dirigeante')),
    (user_b, 'b@org-b.test', jsonb_build_object('company_name', 'Org B', 'first_name', 'Bob', 'last_name', 'B', 'job_title', 'Dirigeant'));

  select organization_id into org_a from public.profiles where id = user_a;
  select organization_id into org_b from public.profiles where id = user_b;

  if org_a is null or org_b is null then
    raise exception 'FAIL: handle_new_user did not create a profile for both users';
  end if;
  if org_a = org_b then
    raise exception 'FAIL: two independent sign-ups landed in the same organization';
  end if;

  raise notice 'OK: sign-up trigger created % and % in separate organizations', user_a, user_b;

  -- Seed one project per org as postgres (bypasses RLS as table owner).
  insert into public.projects (organization_id, name, created_by)
  values (org_a, 'Dossier Org A', user_a) returning id into project_a;
  insert into public.projects (organization_id, name, created_by)
  values (org_b, 'Dossier Org B', user_b) returning id into project_b;

  insert into public.checklist_items (organization_id, project_id, label, created_by)
  values (org_a, project_a, 'Tâche Org A', user_a);
  insert into public.checklist_items (organization_id, project_id, label, created_by)
  values (org_b, project_b, 'Tâche Org B', user_b);

  -- Act as user A.
  set local role authenticated;
  perform set_config('request.jwt.claims', json_build_object('sub', user_a)::text, true);

  select count(*) into visible_count from public.projects;
  if visible_count <> 1 then
    raise exception 'FAIL: user A sees % projects, expected 1', visible_count;
  end if;

  select organization_id into visible_org_id from public.projects limit 1;
  if visible_org_id <> org_a then
    raise exception 'FAIL: user A''s visible project belongs to the wrong org';
  end if;

  select count(*) into visible_count from public.projects where id = project_b;
  if visible_count <> 0 then
    raise exception 'FAIL: user A can see org B''s project by id';
  end if;

  select count(*) into visible_count from public.checklist_items;
  if visible_count <> 1 then
    raise exception 'FAIL: user A sees % checklist items, expected 1', visible_count;
  end if;

  select count(*) into visible_count from public.organizations;
  if visible_count <> 1 then
    raise exception 'FAIL: user A sees % organizations, expected 1', visible_count;
  end if;

  select count(*) into visible_count from public.profiles;
  if visible_count <> 1 then
    raise exception 'FAIL: user A sees % profiles, expected 1 (their own org only)', visible_count;
  end if;

  -- user A must not be able to write into org B's tenant.
  begin
    insert into public.projects (organization_id, name, created_by)
    values (org_b, 'Hostile insert', user_a);
    raise exception 'FAIL: user A was allowed to insert a project into org B';
  exception
    when insufficient_privilege or check_violation or others then
      -- RLS with_check violation is what should happen; re-raise anything
      -- that is our own FAIL above.
      if sqlerrm like 'FAIL:%' then
        raise;
      end if;
      raise notice 'OK: cross-org insert correctly rejected (%.)', sqlerrm;
  end;

  -- Updating a row that isn't visible must affect zero rows, not error.
  update public.projects set name = 'Renamed by A' where id = project_b;
  get diagnostics visible_count = row_count;
  if visible_count <> 0 then
    raise exception 'FAIL: user A updated a row belonging to org B';
  end if;

  raise notice 'OK: user A is fully isolated from org B';

  -- Act as user B: symmetric checks.
  set local role authenticated;
  perform set_config('request.jwt.claims', json_build_object('sub', user_b)::text, true);

  select count(*) into visible_count from public.projects where id = project_a;
  if visible_count <> 0 then
    raise exception 'FAIL: user B can see org A''s project by id';
  end if;

  select count(*) into visible_count from public.projects;
  if visible_count <> 1 then
    raise exception 'FAIL: user B sees % projects, expected 1', visible_count;
  end if;

  raise notice 'OK: user B is fully isolated from org A';

  -- Anonymous (no session at all): must see nothing, on any tenant table.
  reset role;
  set local role anon;
  perform set_config('request.jwt.claims', '', true);

  select count(*) into visible_count from public.projects;
  if visible_count <> 0 then
    raise exception 'FAIL: anon role can see % projects, expected 0', visible_count;
  end if;

  select count(*) into visible_count from public.organizations;
  if visible_count <> 0 then
    raise exception 'FAIL: anon role can see % organizations, expected 0', visible_count;
  end if;

  raise notice 'OK: anonymous access sees zero rows across tenant tables';
  raise notice 'ALL RLS ISOLATION CHECKS PASSED';
end;
$$;

rollback;
