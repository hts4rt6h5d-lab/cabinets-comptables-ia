-- Cross-checks the "documents" table RLS together with the storage object
-- path convention the app writes (buildStoragePath in
-- web/src/lib/documents/storage.ts): "<organization_id>/<project_id>/<document_id>_<filename>".
-- Confirms a document row and its storage object stay consistent and that
-- org isolation holds across both at once.

begin;

do $$
declare
  user_a uuid := gen_random_uuid();
  user_b uuid := gen_random_uuid();
  org_a uuid;
  org_b uuid;
  project_a uuid;
  document_a uuid := gen_random_uuid();
  storage_path_a text;
  visible_count int;
begin
  insert into auth.users (id, email, raw_user_meta_data) values
    (user_a, 'a@doc-a.test', jsonb_build_object('company_name', 'Doc Org A')),
    (user_b, 'b@doc-b.test', jsonb_build_object('company_name', 'Doc Org B'));

  select organization_id into org_a from public.profiles where id = user_a;
  select organization_id into org_b from public.profiles where id = user_b;

  insert into public.projects (organization_id, name, created_by)
  values (org_a, 'Dossier A', user_a) returning id into project_a;

  storage_path_a := org_a::text || '/' || project_a::text || '/' || document_a::text || '_CCTP.pdf';

  insert into public.documents (id, organization_id, project_id, file_name, storage_path, mime_type, byte_size, status)
  values (document_a, org_a, project_a, 'CCTP.pdf', storage_path_a, 'application/pdf', 1024, 'validated');

  insert into storage.objects (bucket_id, name, owner)
  values ('documents', storage_path_a, user_a);

  -- Act as user B: must see neither the document row nor the storage object.
  set local role authenticated;
  perform set_config('request.jwt.claims', json_build_object('sub', user_b)::text, true);

  select count(*) into visible_count from public.documents where id = document_a;
  if visible_count <> 0 then
    raise exception 'FAIL: user B can see org A''s document row';
  end if;

  select count(*) into visible_count from storage.objects where name = storage_path_a;
  if visible_count <> 0 then
    raise exception 'FAIL: user B can see org A''s storage object';
  end if;

  -- Act as user A: must see both, and they must agree on the same path.
  set local role authenticated;
  perform set_config('request.jwt.claims', json_build_object('sub', user_a)::text, true);

  select count(*) into visible_count
  from public.documents d
  join storage.objects o on o.name = d.storage_path
  where d.id = document_a and o.bucket_id = 'documents';
  if visible_count <> 1 then
    raise exception 'FAIL: user A cannot join their own document row to its storage object';
  end if;

  raise notice 'ALL DOCUMENT + STORAGE CONSISTENCY CHECKS PASSED';
end;
$$;

rollback;
