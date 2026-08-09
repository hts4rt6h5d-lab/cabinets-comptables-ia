-- Multi-tenant isolation test for the "documents" storage bucket policies
-- in supabase/migrations/20260810120000_storage_documents_bucket.sql.
-- Portable to any Supabase Postgres; run inside a transaction that is
-- always rolled back.
--
--   cat supabase/tests/storage_isolation.sql | psql <connection-string>

begin;

do $$
declare
  user_a uuid := gen_random_uuid();
  user_b uuid := gen_random_uuid();
  org_a uuid;
  org_b uuid;
  visible_count int;
begin
  insert into auth.users (id, email, raw_user_meta_data) values
    (user_a, 'a@storage-a.test', jsonb_build_object('company_name', 'Storage Org A')),
    (user_b, 'b@storage-b.test', jsonb_build_object('company_name', 'Storage Org B'));

  select organization_id into org_a from public.profiles where id = user_a;
  select organization_id into org_b from public.profiles where id = user_b;

  -- Seed one object per org, as postgres (bypasses RLS as table owner).
  insert into storage.objects (bucket_id, name, owner) values
    ('documents', org_a::text || '/proj-a/doc_cctp.pdf', user_a),
    ('documents', org_b::text || '/proj-b/doc_cctp.pdf', user_b);

  -- Act as user A.
  set local role authenticated;
  perform set_config('request.jwt.claims', json_build_object('sub', user_a)::text, true);

  select count(*) into visible_count from storage.objects where bucket_id = 'documents';
  if visible_count <> 1 then
    raise exception 'FAIL: user A sees % objects in the bucket, expected 1', visible_count;
  end if;

  -- user A must not be able to upload into org B's folder.
  begin
    insert into storage.objects (bucket_id, name, owner)
    values ('documents', org_b::text || '/proj-b/hostile.pdf', user_a);
    raise exception 'FAIL: user A was allowed to upload into org B''s folder';
  exception
    when insufficient_privilege or others then
      if sqlerrm like 'FAIL:%' then
        raise;
      end if;
      raise notice 'OK: cross-org upload correctly rejected (%.)', sqlerrm;
  end;

  -- Deleting an object that isn't visible must affect zero rows.
  delete from storage.objects where bucket_id = 'documents' and name like org_b::text || '/%';
  get diagnostics visible_count = row_count;
  if visible_count <> 0 then
    raise exception 'FAIL: user A deleted an object belonging to org B';
  end if;

  raise notice 'OK: user A is fully isolated from org B''s documents';

  -- Anonymous: zero visibility, matching the tenant tables.
  reset role;
  set local role anon;
  perform set_config('request.jwt.claims', '', true);

  select count(*) into visible_count from storage.objects where bucket_id = 'documents';
  if visible_count <> 0 then
    raise exception 'FAIL: anon role can see % storage objects, expected 0', visible_count;
  end if;

  raise notice 'ALL STORAGE ISOLATION CHECKS PASSED';
end;
$$;

rollback;
