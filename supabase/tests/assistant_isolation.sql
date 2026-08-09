-- Multi-tenant isolation test for the Q&A assistant tables (conversations,
-- messages), added in Étape 9. Same portable, always-rolled-back pattern as
-- rls_isolation.sql — a clean run with no output beyond NOTICEs is a pass.
--
--   cat supabase/tests/assistant_isolation.sql | psql <connection-string>

begin;

do $$
declare
  user_a uuid := gen_random_uuid();
  user_b uuid := gen_random_uuid();
  org_a uuid;
  org_b uuid;
  project_a uuid;
  project_b uuid;
  conversation_a uuid;
  conversation_b uuid;
  visible_count int;
begin
  insert into auth.users (id, email, raw_user_meta_data) values
    (user_a, 'a@assistant-a.test', jsonb_build_object('company_name', 'Org A', 'first_name', 'Alice', 'last_name', 'A', 'job_title', 'Dirigeante')),
    (user_b, 'b@assistant-b.test', jsonb_build_object('company_name', 'Org B', 'first_name', 'Bob', 'last_name', 'B', 'job_title', 'Dirigeant'));

  select organization_id into org_a from public.profiles where id = user_a;
  select organization_id into org_b from public.profiles where id = user_b;

  insert into public.projects (organization_id, name, created_by)
  values (org_a, 'Dossier Org A', user_a) returning id into project_a;
  insert into public.projects (organization_id, name, created_by)
  values (org_b, 'Dossier Org B', user_b) returning id into project_b;

  insert into public.conversations (organization_id, project_id, created_by)
  values (org_a, project_a, user_a) returning id into conversation_a;
  insert into public.conversations (organization_id, project_id, created_by)
  values (org_b, project_b, user_b) returning id into conversation_b;

  insert into public.messages (organization_id, conversation_id, role, content, source_document_id, source_page, confidence)
  values
    (org_a, conversation_a, 'user', 'Quelle est la pénalité de retard ?', null, null, null),
    (org_a, conversation_a, 'assistant', '480 euros par jour.', null, 31, 'confirmed'),
    (org_b, conversation_b, 'user', 'Question confidentielle Org B', null, null, null);

  -- Act as user A.
  set local role authenticated;
  perform set_config('request.jwt.claims', json_build_object('sub', user_a)::text, true);

  select count(*) into visible_count from public.conversations;
  if visible_count <> 1 then
    raise exception 'FAIL: user A sees % conversations, expected 1', visible_count;
  end if;

  select count(*) into visible_count from public.conversations where id = conversation_b;
  if visible_count <> 0 then
    raise exception 'FAIL: user A can see org B''s conversation by id';
  end if;

  select count(*) into visible_count from public.messages;
  if visible_count <> 2 then
    raise exception 'FAIL: user A sees % messages, expected 2 (their own conversation only)', visible_count;
  end if;

  select count(*) into visible_count from public.messages where content like '%confidentielle%';
  if visible_count <> 0 then
    raise exception 'FAIL: user A can read a message belonging to org B''s conversation';
  end if;

  -- user A must not be able to post into org B's conversation.
  begin
    insert into public.messages (organization_id, conversation_id, role, content)
    values (org_b, conversation_b, 'user', 'Hostile insert');
    raise exception 'FAIL: user A was allowed to insert a message into org B''s conversation';
  exception
    when insufficient_privilege or check_violation or others then
      if sqlerrm like 'FAIL:%' then
        raise;
      end if;
      raise notice 'OK: cross-org message insert correctly rejected (%.)', sqlerrm;
  end;

  raise notice 'OK: user A''s assistant conversation is fully isolated from org B';

  -- Anonymous: must see nothing.
  reset role;
  set local role anon;
  perform set_config('request.jwt.claims', '', true);

  select count(*) into visible_count from public.conversations;
  if visible_count <> 0 then
    raise exception 'FAIL: anon role can see % conversations, expected 0', visible_count;
  end if;

  select count(*) into visible_count from public.messages;
  if visible_count <> 0 then
    raise exception 'FAIL: anon role can see % messages, expected 0', visible_count;
  end if;

  raise notice 'OK: anonymous access sees zero rows on conversations/messages';
  raise notice 'ALL ASSISTANT ISOLATION CHECKS PASSED';
end;
$$;

rollback;
