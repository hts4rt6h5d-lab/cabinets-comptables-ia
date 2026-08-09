-- Covers the two Étape 10 hardening additions: the documents.checksum
-- uniqueness guard (duplicate file submission) and rate_limit_events RLS
-- isolation. Same portable, always-rolled-back pattern as the other test
-- files — a clean run with no output beyond NOTICEs is a pass.
--
--   cat supabase/tests/rate_limit_and_checksum.sql | psql <connection-string>

begin;

-- ============================================================================
-- documents.checksum idempotency
-- ============================================================================
do $$
declare
  org_id uuid;
  project_id uuid;
begin
  insert into public.organizations (name) values ('Checksum Test Org') returning id into org_id;
  insert into public.projects (organization_id, name) values (org_id, 'Projet Test') returning id into project_id;

  insert into public.documents (organization_id, project_id, file_name, storage_path, mime_type, byte_size, checksum)
  values (org_id, project_id, 'a.pdf', 'path/a.pdf', 'application/pdf', 100, 'abc123');

  begin
    insert into public.documents (organization_id, project_id, file_name, storage_path, mime_type, byte_size, checksum)
    values (org_id, project_id, 'a-renamed.pdf', 'path/a-renamed.pdf', 'application/pdf', 100, 'abc123');
    raise exception 'FAIL: duplicate checksum in the same project was allowed';
  exception
    when unique_violation then
      raise notice 'OK: duplicate file (same checksum, same project) correctly rejected';
  end;

  -- Two null checksums (legacy rows / not-yet-checksummed images) must not collide.
  insert into public.documents (organization_id, project_id, file_name, storage_path, mime_type, byte_size, checksum)
  values (org_id, project_id, 'b.jpg', 'path/b.jpg', 'image/jpeg', 100, null);
  insert into public.documents (organization_id, project_id, file_name, storage_path, mime_type, byte_size, checksum)
  values (org_id, project_id, 'c.jpg', 'path/c.jpg', 'image/jpeg', 100, null);
  raise notice 'OK: two null checksums did not collide';
end;
$$;

-- ============================================================================
-- rate_limit_events isolation
-- ============================================================================
do $$
declare
  user_a uuid := gen_random_uuid();
  user_b uuid := gen_random_uuid();
  org_a uuid;
  org_b uuid;
  visible_count int;
begin
  insert into auth.users (id, email, raw_user_meta_data) values
    (user_a, 'a@rl-a.test', jsonb_build_object('company_name', 'Org A', 'first_name', 'Alice', 'last_name', 'A', 'job_title', 'Dirigeante')),
    (user_b, 'b@rl-b.test', jsonb_build_object('company_name', 'Org B', 'first_name', 'Bob', 'last_name', 'B', 'job_title', 'Dirigeant'));

  select organization_id into org_a from public.profiles where id = user_a;
  select organization_id into org_b from public.profiles where id = user_b;

  insert into public.rate_limit_events (organization_id, action) values (org_a, 'ask_question');
  insert into public.rate_limit_events (organization_id, action) values (org_b, 'ask_question');

  set local role authenticated;
  perform set_config('request.jwt.claims', json_build_object('sub', user_a)::text, true);

  select count(*) into visible_count from public.rate_limit_events;
  if visible_count <> 1 then
    raise exception 'FAIL: user A sees % rate_limit_events, expected 1', visible_count;
  end if;

  begin
    insert into public.rate_limit_events (organization_id, action) values (org_b, 'ask_question');
    raise exception 'FAIL: user A was allowed to insert a rate_limit_event into org B';
  exception
    when insufficient_privilege or check_violation or others then
      if sqlerrm like 'FAIL:%' then
        raise;
      end if;
      raise notice 'OK: cross-org rate_limit_events insert correctly rejected (%.)', sqlerrm;
  end;

  raise notice 'OK: rate_limit_events isolated per organization';
  raise notice 'ALL RATE LIMIT / CHECKSUM CHECKS PASSED';
end;
$$;

rollback;
