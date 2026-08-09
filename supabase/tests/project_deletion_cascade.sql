-- Verifies that deleting a project really does cascade to every table that
-- references it, rather than trusting the "on delete cascade" foreign keys
-- in the migrations by reading alone. Same portable, always-rolled-back
-- pattern as the other test files.
--
--   cat supabase/tests/project_deletion_cascade.sql | psql <connection-string>

begin;

do $$
declare
  v_org_id uuid;
  v_project_id uuid;
  v_document_id uuid;
  v_analysis_id uuid;
begin
  insert into public.organizations (name) values ('Cascade Test Org') returning id into v_org_id;
  insert into public.projects (organization_id, name) values (v_org_id, 'Projet à supprimer') returning id into v_project_id;
  insert into public.documents (organization_id, project_id, file_name, storage_path, mime_type, byte_size)
    values (v_org_id, v_project_id, 'a.pdf', 'path/a.pdf', 'application/pdf', 100) returning id into v_document_id;
  insert into public.document_pages (organization_id, document_id, page_number, raw_text)
    values (v_org_id, v_document_id, 1, 'texte');
  insert into public.analyses (organization_id, project_id, status) values (v_org_id, v_project_id, 'completed') returning id into v_analysis_id;
  insert into public.alerts (organization_id, project_id, analysis_id, level, title, explanation)
    values (v_org_id, v_project_id, v_analysis_id, 'critical', 'Alerte test', 'Explication test');
  insert into public.checklist_items (organization_id, project_id, analysis_id, label)
    values (v_org_id, v_project_id, v_analysis_id, 'Action test');
  insert into public.conversations (organization_id, project_id) values (v_org_id, v_project_id);

  if (select count(*) from public.documents where project_id = v_project_id) <> 1
    or (select count(*) from public.document_pages where document_id = v_document_id) <> 1
    or (select count(*) from public.analyses where project_id = v_project_id) <> 1
    or (select count(*) from public.alerts where project_id = v_project_id) <> 1
    or (select count(*) from public.checklist_items where project_id = v_project_id) <> 1
    or (select count(*) from public.conversations where project_id = v_project_id) <> 1
  then
    raise exception 'FAIL: fixture setup did not insert one row per table as expected';
  end if;

  delete from public.projects where id = v_project_id;

  if exists (select 1 from public.documents where project_id = v_project_id) then
    raise exception 'FAIL: documents survived project deletion';
  end if;
  if exists (select 1 from public.document_pages where document_id = v_document_id) then
    raise exception 'FAIL: document_pages survived project deletion';
  end if;
  if exists (select 1 from public.analyses where project_id = v_project_id) then
    raise exception 'FAIL: analyses survived project deletion';
  end if;
  if exists (select 1 from public.alerts where project_id = v_project_id) then
    raise exception 'FAIL: alerts survived project deletion';
  end if;
  if exists (select 1 from public.checklist_items where project_id = v_project_id) then
    raise exception 'FAIL: checklist_items survived project deletion';
  end if;
  if exists (select 1 from public.conversations where project_id = v_project_id) then
    raise exception 'FAIL: conversations survived project deletion';
  end if;

  raise notice 'OK: deleting a project cascades to documents, pages, analyses, alerts, checklist items and conversations';
  raise notice 'ALL PROJECT DELETION CASCADE CHECKS PASSED';
end;
$$;

rollback;
