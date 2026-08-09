-- Private bucket for uploaded project documents. Objects are stored at
-- "<organization_id>/<project_id>/<document_id>_<filename>" — the tenant id
-- baked into the path is a second, independent layer of isolation on top of
-- the RLS policies below (defense in depth: even a policy bug can't cross
-- a path boundary an attacker doesn't know).
insert into storage.buckets (id, name, public)
values ('documents', 'documents', false)
on conflict (id) do nothing;

-- storage.foldername(name) splits the object path and returns every segment
-- except the filename itself, e.g. 'org/project/doc_x.pdf' -> {org, project}.
create policy "documents_bucket_select_own_org" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'documents'
    and (storage.foldername(name))[1] = public.current_organization_id()::text
  );

create policy "documents_bucket_insert_own_org" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'documents'
    and (storage.foldername(name))[1] = public.current_organization_id()::text
  );

create policy "documents_bucket_delete_own_org" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'documents'
    and (storage.foldername(name))[1] = public.current_organization_id()::text
  );

-- No update policy: documents are immutable once uploaded — a re-analysis
-- adds a new analyses row, it never mutates the stored file.
