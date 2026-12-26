-- Executable Research Desk access tests. Not a migration.
-- Do not run this until 20261226140000_research_desk_normalized.sql
-- has been applied to mmwa-research-desk-dev (gvnzclkohtdsmvnxlndk).
-- Do not run it against supabase-camel-lantern (uhkmgirkogzmnkkidcgm).
--
-- The script opens one transaction and ends with ROLLBACK.
-- A failure aborts that transaction. Neither path commits.
-- Run it as postgres in the SQL editor. postgres can switch to
-- anon, authenticated and service_role. The authenticated API role cannot.
--
-- Not automated here:
--   postgres and supabase_admin are platform superusers. They bypass
--   grants and row level security. This script proves the API roles
--   are restricted. It cannot take that bypass away from the platform owner.
--   If the auth.users insert fails because the hosted Auth schema has
--   a required column or trigger this script does not know about, stop
--   and roll back. Do not work around it by disabling a trigger.

begin;

create temp table research_access_results (
  name text primary key,
  passed boolean not null,
  detail text not null
) on commit drop;

insert into auth.users (
  instance_id,
  id,
  aud,
  role,
  email,
  encrypted_password,
  email_confirmed_at,
  raw_app_meta_data,
  raw_user_meta_data,
  created_at,
  updated_at,
  confirmation_token,
  recovery_token,
  email_change_token_new,
  email_change
) values
  (
    '00000000-0000-0000-0000-000000000000',
    '11111111-1111-4111-8111-111111111111',
    'authenticated',
    'authenticated',
    'a.research-desk-test@example.invalid',
    '',
    now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{}'::jsonb,
    now(),
    now(),
    '',
    '',
    '',
    ''
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '22222222-2222-4222-8222-222222222222',
    'authenticated',
    'authenticated',
    'b.research-desk-test@example.invalid',
    '',
    now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{}'::jsonb,
    now(),
    now(),
    '',
    '',
    '',
    ''
  );

create or replace function pg_temp.act(actor uuid, email text, jwt_role text)
returns void
language plpgsql
as $$
begin
  perform set_config(
    'request.jwt.claims',
    json_build_object('sub', actor, 'email', email, 'role', jwt_role)::text,
    true
  );
  perform set_config('request.jwt.claim.sub', actor::text, true);
  perform set_config('request.jwt.claim.role', jwt_role, true);
end;
$$;

create or replace function pg_temp.record(test_name text, did_pass boolean, test_detail text)
returns void
language plpgsql
as $$
begin
  insert into research_access_results(name, passed, detail)
  values (test_name, did_pass, test_detail);
end;
$$;

select pg_temp.act(
  '11111111-1111-4111-8111-111111111111',
  'a.research-desk-test@example.invalid',
  'authenticated'
);

insert into public.research_sessions (
  id, version, owner_id, owner_email, title, status, created_at, updated_at
) values
  (
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    1,
    '11111111-1111-4111-8111-111111111111',
    'a.research-desk-test@example.invalid',
    'Access test session A',
    'open',
    now(),
    now()
  ),
  (
    'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    1,
    '11111111-1111-4111-8111-111111111111',
    'a.research-desk-test@example.invalid',
    'Access test session B',
    'open',
    now(),
    now()
  );

select pg_temp.act(
  '22222222-2222-4222-8222-222222222222',
  'b.research-desk-test@example.invalid',
  'authenticated'
);

insert into public.research_sessions (
  id, version, owner_id, owner_email, title, status, created_at, updated_at
) values (
  'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
  1,
  '22222222-2222-4222-8222-222222222222',
  'b.research-desk-test@example.invalid',
  'Access test session C',
  'open',
  now(),
  now()
);

select pg_temp.act(
  '11111111-1111-4111-8111-111111111111',
  'a.research-desk-test@example.invalid',
  'authenticated'
);

insert into public.research_sources (
  id, session_id, owner_id, kind, source_tier, title
) values (
  'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  '11111111-1111-4111-8111-111111111111',
  'official',
  'primary',
  'Source in session A'
);

insert into public.research_passages (
  id, session_id, source_id, owner_id, body
) values (
  'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
  '11111111-1111-4111-8111-111111111111',
  'A passage from session A.'
);

insert into public.research_claims (
  id, session_id, owner_id, statement, position
) values (
  'f0f0f0f0-f0f0-40f0-80f0-f0f0f0f0f0f0',
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  '11111111-1111-4111-8111-111111111111',
  'Claim in session A.',
  0
);

insert into public.research_reports (
  id, session_id, owner_id, summary
) values (
  'abababab-abab-4aba-8aba-abababababab',
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  '11111111-1111-4111-8111-111111111111',
  'Report for session A.'
);

insert into public.research_drafts (
  id, session_id, owner_id, body_markdown
) values (
  'cdcdcdcd-cdcd-4cdc-8cdc-cdcdcdcdcdcd',
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  '11111111-1111-4111-8111-111111111111',
  'Draft for session A.'
);

insert into public.editorial_memory (
  id, session_id, owner_id, topic, note
) values (
  '12121212-1212-4121-8121-121212121212',
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  '11111111-1111-4111-8111-111111111111',
  'test topic',
  'A note that may be detached but not moved.'
);

do $$
declare
  seen integer;
begin
  execute 'reset role';
  perform pg_temp.act(
    '11111111-1111-4111-8111-111111111111',
    'a.research-desk-test@example.invalid',
    'authenticated'
  );

  begin
    insert into public.research_passages (
      id, session_id, source_id, owner_id, body
    ) values (
      '13131313-1313-4131-8131-131313131313',
      'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
      'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
      '11111111-1111-4111-8111-111111111111',
      'Wrong session.'
    );
    perform pg_temp.record('cross_session_passage_rejected', false, 'insert succeeded');
  exception
    when foreign_key_violation then
      perform pg_temp.record('cross_session_passage_rejected', true, sqlerrm);
    when others then
      perform pg_temp.record('cross_session_passage_rejected', false, sqlstate || ' ' || sqlerrm);
  end;

  begin
    execute 'set constraints all deferred';
    insert into public.claim_assessments (
      id, session_id, claim_id, owner_id, status, rationale
    ) values (
      '14141414-1414-4141-8141-141414141414',
      'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
      'f0f0f0f0-f0f0-40f0-80f0-f0f0f0f0f0f0',
      '11111111-1111-4111-8111-111111111111',
      'unverified',
      'Wrong session.'
    );
    perform pg_temp.record('cross_session_assessment_rejected', false, 'insert succeeded');
  exception
    when foreign_key_violation then
      perform pg_temp.record('cross_session_assessment_rejected', true, sqlerrm);
    when others then
      perform pg_temp.record('cross_session_assessment_rejected', false, sqlstate || ' ' || sqlerrm);
  end;

  begin
    insert into public.claim_assessment_passages (
      assessment_id, passage_id, session_id
    ) values (
      '15151515-1515-4151-8151-151515151515',
      'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
      'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'
    );
    perform pg_temp.record('cross_session_link_rejected', false, 'insert succeeded');
  exception
    when foreign_key_violation then
      perform pg_temp.record('cross_session_link_rejected', true, sqlerrm);
    when others then
      perform pg_temp.record('cross_session_link_rejected', false, sqlstate || ' ' || sqlerrm);
  end;

  begin
    insert into public.research_report_items (
      id, report_id, session_id, kind, body, position
    ) values (
      '16161616-1616-4161-8161-161616161616',
      'abababab-abab-4aba-8aba-abababababab',
      'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
      'finding',
      'Wrong session.',
      0
    );
    perform pg_temp.record('cross_session_report_item_rejected', false, 'insert succeeded');
  exception
    when foreign_key_violation then
      perform pg_temp.record('cross_session_report_item_rejected', true, sqlerrm);
    when others then
      perform pg_temp.record('cross_session_report_item_rejected', false, sqlstate || ' ' || sqlerrm);
  end;

  begin
    insert into public.research_draft_headlines (
      id, draft_id, session_id, text, rationale, position
    ) values (
      '17171717-1717-4171-8171-171717171717',
      'cdcdcdcd-cdcd-4cdc-8cdc-cdcdcdcdcdcd',
      'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
      'Wrong session',
      'Should fail.',
      0
    );
    perform pg_temp.record('cross_session_headline_rejected', false, 'insert succeeded');
  exception
    when foreign_key_violation then
      perform pg_temp.record('cross_session_headline_rejected', true, sqlerrm);
    when others then
      perform pg_temp.record('cross_session_headline_rejected', false, sqlstate || ' ' || sqlerrm);
  end;

  begin
    insert into public.research_report_items (
      id, report_id, session_id, kind, body, position
    ) values (
      '18181818-1818-4181-8181-181818181818',
      'abababab-abab-4aba-8aba-abababababab',
      'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      'finding',
      'Same session.',
      0
    );
    insert into public.research_draft_headlines (
      id, draft_id, session_id, text, rationale, position
    ) values (
      '19191919-1919-4191-8191-191919191919',
      'cdcdcdcd-cdcd-4cdc-8cdc-cdcdcdcdcdcd',
      'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      'Same session',
      'Allowed.',
      0
    );
    perform pg_temp.record('same_session_children_allowed', true, 'report item and headline inserted');
  exception
    when others then
      perform pg_temp.record('same_session_children_allowed', false, sqlstate || ' ' || sqlerrm);
  end;

  begin
    execute 'set constraints all deferred';
    insert into public.claim_assessments (
      id, session_id, claim_id, owner_id, status, rationale
    ) values (
      '20202020-2020-4020-8020-202020202020',
      'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      'f0f0f0f0-f0f0-40f0-80f0-f0f0f0f0f0f0',
      '11111111-1111-4111-8111-111111111111',
      'supported',
      'No passage yet.'
    );
    execute 'set constraints all immediate';
    perform pg_temp.record('supported_without_passage_rejected', false, 'commit check allowed it');
  exception
    when others then
      perform pg_temp.record(
        'supported_without_passage_rejected',
        sqlerrm like '%requires a same-session source passage%',
        sqlerrm
      );
  end;

  begin
    execute 'set constraints all deferred';
    insert into public.claim_assessments (
      id, session_id, claim_id, owner_id, status, rationale
    ) values (
      '21212121-2121-4121-8121-212121212121',
      'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      'f0f0f0f0-f0f0-40f0-80f0-f0f0f0f0f0f0',
      '11111111-1111-4111-8111-111111111111',
      'partially_supported',
      'No passage yet.'
    );
    execute 'set constraints all immediate';
    perform pg_temp.record('partially_supported_without_passage_rejected', false, 'commit check allowed it');
  exception
    when others then
      perform pg_temp.record(
        'partially_supported_without_passage_rejected',
        sqlerrm like '%requires a same-session source passage%',
        sqlerrm
      );
  end;

  begin
    execute 'set constraints all deferred';
    insert into public.claim_assessments (
      id, session_id, claim_id, owner_id, status, rationale
    ) values (
      '23232323-2323-4232-8232-232323232323',
      'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      'f0f0f0f0-f0f0-40f0-80f0-f0f0f0f0f0f0',
      '11111111-1111-4111-8111-111111111111',
      'contradicted',
      'No passage yet.'
    );
    execute 'set constraints all immediate';
    perform pg_temp.record('contradicted_without_passage_rejected', false, 'commit check allowed it');
  exception
    when others then
      perform pg_temp.record(
        'contradicted_without_passage_rejected',
        sqlerrm like '%requires a same-session source passage%',
        sqlerrm
      );
  end;

  begin
    execute 'set constraints all deferred';
    insert into public.claim_assessments (
      id, session_id, claim_id, owner_id, status, rationale
    ) values (
      '24242424-2424-4242-8242-242424242424',
      'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      'f0f0f0f0-f0f0-40f0-80f0-f0f0f0f0f0f0',
      '11111111-1111-4111-8111-111111111111',
      'outdated',
      'No passage yet.'
    );
    execute 'set constraints all immediate';
    perform pg_temp.record('outdated_without_passage_rejected', false, 'commit check allowed it');
  exception
    when others then
      perform pg_temp.record(
        'outdated_without_passage_rejected',
        sqlerrm like '%requires a same-session source passage%',
        sqlerrm
      );
  end;

  begin
    execute 'set constraints all deferred';
    insert into public.claim_assessments (
      id, session_id, claim_id, owner_id, status, rationale
    ) values (
      '25252525-2525-4252-8252-252525252525',
      'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      'f0f0f0f0-f0f0-40f0-80f0-f0f0f0f0f0f0',
      '11111111-1111-4111-8111-111111111111',
      'unverified',
      'No passage is allowed.'
    );
    execute 'set constraints all immediate';
    perform pg_temp.record('unverified_without_passage_allowed', true, 'deferred check passed');
  exception
    when others then
      perform pg_temp.record('unverified_without_passage_allowed', false, sqlstate || ' ' || sqlerrm);
  end;

  begin
    execute 'set constraints all deferred';
    insert into public.claim_assessments (
      id, session_id, claim_id, owner_id, status, rationale
    ) values (
      '26262626-2626-4262-8262-262626262626',
      'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      'f0f0f0f0-f0f0-40f0-80f0-f0f0f0f0f0f0',
      '11111111-1111-4111-8111-111111111111',
      'requires_human_confirmation',
      'No passage is allowed.'
    );
    execute 'set constraints all immediate';
    perform pg_temp.record('requires_human_confirmation_without_passage_allowed', true, 'deferred check passed');
  exception
    when others then
      perform pg_temp.record(
        'requires_human_confirmation_without_passage_allowed',
        false,
        sqlstate || ' ' || sqlerrm
      );
  end;

  begin
    execute 'set constraints all deferred';
    insert into public.claim_assessments (
      id, session_id, claim_id, owner_id, status, rationale
    ) values (
      '27272727-2727-4272-8272-272727272727',
      'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      'f0f0f0f0-f0f0-40f0-80f0-f0f0f0f0f0f0',
      '11111111-1111-4111-8111-111111111111',
      'supported',
      'Linked to a passage.'
    );
    insert into public.claim_assessment_passages (
      assessment_id, passage_id, session_id
    ) values (
      '27272727-2727-4272-8272-272727272727',
      'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
      'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
    );
    execute 'set constraints all immediate';
    perform pg_temp.record('supported_with_passage_allowed', true, 'deferred check passed');
  exception
    when others then
      perform pg_temp.record('supported_with_passage_allowed', false, sqlstate || ' ' || sqlerrm);
  end;

  begin
    execute 'set constraints all deferred';
    delete from public.claim_assessment_passages
    where assessment_id = '27272727-2727-4272-8272-272727272727';
    execute 'set constraints all immediate';
    perform pg_temp.record('delete_last_link_rejected', false, 'deleting the last passage was allowed');
  exception
    when others then
      perform pg_temp.record(
        'delete_last_link_rejected',
        sqlerrm like '%requires a same-session source passage%',
        sqlerrm
      );
  end;

  begin
    execute 'set constraints all deferred';
    insert into public.research_sessions (
      id, version, owner_id, owner_email, title, status, created_at, updated_at
    ) values (
      'a1a1a1a1-a1a1-41a1-81a1-a1a1a1a1a1a1',
      1,
      '11111111-1111-4111-8111-111111111111',
      'a.research-desk-test@example.invalid',
      'Session deleted with evidence',
      'open',
      now(),
      now()
    );
    insert into public.research_sources (
      id, session_id, owner_id, kind, source_tier, title
    ) values (
      'a2a2a2a2-a2a2-42a2-82a2-a2a2a2a2a2a2',
      'a1a1a1a1-a1a1-41a1-81a1-a1a1a1a1a1a1',
      '11111111-1111-4111-8111-111111111111',
      'official',
      'primary',
      'Source deleted with the session'
    );
    insert into public.research_passages (
      id, session_id, source_id, owner_id, body
    ) values (
      'a3a3a3a3-a3a3-43a3-83a3-a3a3a3a3a3a3',
      'a1a1a1a1-a1a1-41a1-81a1-a1a1a1a1a1a1',
      'a2a2a2a2-a2a2-42a2-82a2-a2a2a2a2a2a2',
      '11111111-1111-4111-8111-111111111111',
      'Passage cited by the deleted session.'
    );
    insert into public.research_claims (
      id, session_id, owner_id, statement, position
    ) values (
      'a4a4a4a4-a4a4-44a4-84a4-a4a4a4a4a4a4',
      'a1a1a1a1-a1a1-41a1-81a1-a1a1a1a1a1a1',
      '11111111-1111-4111-8111-111111111111',
      'Claim deleted with the session.',
      0
    );
    insert into public.claim_assessments (
      id, session_id, claim_id, owner_id, status, rationale
    ) values (
      'a5a5a5a5-a5a5-45a5-85a5-a5a5a5a5a5a5',
      'a1a1a1a1-a1a1-41a1-81a1-a1a1a1a1a1a1',
      'a4a4a4a4-a4a4-44a4-84a4-a4a4a4a4a4a4',
      '11111111-1111-4111-8111-111111111111',
      'supported',
      'Cited passage.'
    );
    insert into public.claim_assessment_passages (
      assessment_id, passage_id, session_id
    ) values (
      'a5a5a5a5-a5a5-45a5-85a5-a5a5a5a5a5a5',
      'a3a3a3a3-a3a3-43a3-83a3-a3a3a3a3a3a3',
      'a1a1a1a1-a1a1-41a1-81a1-a1a1a1a1a1a1'
    );
    insert into public.editorial_memory (
      id, session_id, owner_id, topic, note
    ) values (
      'a6a6a6a6-a6a6-46a6-86a6-a6a6a6a6a6a6',
      'a1a1a1a1-a1a1-41a1-81a1-a1a1a1a1a1a1',
      '11111111-1111-4111-8111-111111111111',
      'detach on session delete',
      'This note must not keep a deleted session id.'
    );
    execute 'set constraints all immediate';
    execute 'set constraints all deferred';
    execute 'set local role authenticated';
    delete from public.research_sessions
    where id = 'a1a1a1a1-a1a1-41a1-81a1-a1a1a1a1a1a1';
    execute 'set constraints all immediate';
    execute 'reset role';
    perform pg_temp.record(
      'session_delete_cascades_evidence',
      (
        select
          (select count(*) from public.research_sessions where id = 'a1a1a1a1-a1a1-41a1-81a1-a1a1a1a1a1a1') = 0
          and (select count(*) from public.research_sources where id = 'a2a2a2a2-a2a2-42a2-82a2-a2a2a2a2a2a2') = 0
          and (select count(*) from public.research_passages where id = 'a3a3a3a3-a3a3-43a3-83a3-a3a3a3a3a3a3') = 0
          and (select count(*) from public.research_claims where id = 'a4a4a4a4-a4a4-44a4-84a4-a4a4a4a4a4a4') = 0
          and (select count(*) from public.claim_assessments where id = 'a5a5a5a5-a5a5-45a5-85a5-a5a5a5a5a5a5') = 0
          and (select count(*) from public.claim_assessment_passages where assessment_id = 'a5a5a5a5-a5a5-45a5-85a5-a5a5a5a5a5a5') = 0
          and (select count(*) from public.editorial_memory where id = 'a6a6a6a6-a6a6-46a6-86a6-a6a6a6a6a6a6' and session_id is null) = 1
      ),
      'session and cascaded evidence removed; memory detached'
    );
  exception
    when others then
      execute 'reset role';
      perform pg_temp.record(
        'session_delete_cascades_evidence',
        false,
        sqlstate || ' ' || sqlerrm
      );
  end;

  begin
    execute 'set constraints all deferred';
    insert into public.research_sessions (
      id, version, owner_id, owner_email, title, status, created_at, updated_at
    ) values (
      'b1b1b1b1-b1b1-41b1-81b1-b1b1b1b1b1b1',
      1,
      '11111111-1111-4111-8111-111111111111',
      'a.research-desk-test@example.invalid',
      'Last passage session',
      'open',
      now(),
      now()
    );
    insert into public.research_sources (
      id, session_id, owner_id, kind, source_tier, title
    ) values (
      'b2b2b2b2-b2b2-42b2-82b2-b2b2b2b2b2b2',
      'b1b1b1b1-b1b1-41b1-81b1-b1b1b1b1b1b1',
      '11111111-1111-4111-8111-111111111111',
      'official',
      'primary',
      'Only source'
    );
    insert into public.research_passages (
      id, session_id, source_id, owner_id, body
    ) values (
      'b3b3b3b3-b3b3-43b3-83b3-b3b3b3b3b3b3',
      'b1b1b1b1-b1b1-41b1-81b1-b1b1b1b1b1b1',
      'b2b2b2b2-b2b2-42b2-82b2-b2b2b2b2b2b2',
      '11111111-1111-4111-8111-111111111111',
      'The only cited passage.'
    );
    insert into public.research_claims (
      id, session_id, owner_id, statement, position
    ) values (
      'b4b4b4b4-b4b4-44b4-84b4-b4b4b4b4b4b4',
      'b1b1b1b1-b1b1-41b1-81b1-b1b1b1b1b1b1',
      '11111111-1111-4111-8111-111111111111',
      'Claim with one passage.',
      0
    );
    insert into public.claim_assessments (
      id, session_id, claim_id, owner_id, status, rationale
    ) values (
      'b5b5b5b5-b5b5-45b5-85b5-b5b5b5b5b5b5',
      'b1b1b1b1-b1b1-41b1-81b1-b1b1b1b1b1b1',
      'b4b4b4b4-b4b4-44b4-84b4-b4b4b4b4b4b4',
      '11111111-1111-4111-8111-111111111111',
      'supported',
      'Needs its only passage.'
    );
    insert into public.claim_assessment_passages (
      assessment_id, passage_id, session_id
    ) values (
      'b5b5b5b5-b5b5-45b5-85b5-b5b5b5b5b5b5',
      'b3b3b3b3-b3b3-43b3-83b3-b3b3b3b3b3b3',
      'b1b1b1b1-b1b1-41b1-81b1-b1b1b1b1b1b1'
    );
    execute 'set constraints all immediate';
    execute 'set constraints all deferred';
    execute 'set local role authenticated';
    delete from public.research_passages
    where id = 'b3b3b3b3-b3b3-43b3-83b3-b3b3b3b3b3b3';
    execute 'set constraints all immediate';
    execute 'reset role';
    perform pg_temp.record('delete_last_passage_rejected', false, 'deleting the only passage was allowed');
  exception
    when others then
      execute 'reset role';
      perform pg_temp.record(
        'delete_last_passage_rejected',
        sqlerrm like '%requires a same-session source passage%',
        sqlstate || ' ' || sqlerrm
      );
  end;

  begin
    execute 'set constraints all deferred';
    insert into public.research_sessions (
      id, version, owner_id, owner_email, title, status, created_at, updated_at
    ) values (
      'c1c1c1c1-c1c1-41c1-81c1-c1c1c1c1c1c1',
      1,
      '11111111-1111-4111-8111-111111111111',
      'a.research-desk-test@example.invalid',
      'Two passage session',
      'open',
      now(),
      now()
    );
    insert into public.research_sources (
      id, session_id, owner_id, kind, source_tier, title
    ) values (
      'c2c2c2c2-c2c2-42c2-82c2-c2c2c2c2c2c2',
      'c1c1c1c1-c1c1-41c1-81c1-c1c1c1c1c1c1',
      '11111111-1111-4111-8111-111111111111',
      'official',
      'primary',
      'Shared source'
    );
    insert into public.research_passages (
      id, session_id, source_id, owner_id, body
    ) values
      (
        'c3c3c3c3-c3c3-43c3-83c3-c3c3c3c3c3c3',
        'c1c1c1c1-c1c1-41c1-81c1-c1c1c1c1c1c1',
        'c2c2c2c2-c2c2-42c2-82c2-c2c2c2c2c2c2',
        '11111111-1111-4111-8111-111111111111',
        'First cited passage.'
      ),
      (
        'c4c4c4c4-c4c4-44c4-84c4-c4c4c4c4c4c4',
        'c1c1c1c1-c1c1-41c1-81c1-c1c1c1c1c1c1',
        'c2c2c2c2-c2c2-42c2-82c2-c2c2c2c2c2c2',
        '11111111-1111-4111-8111-111111111111',
        'Second cited passage.'
      );
    insert into public.research_claims (
      id, session_id, owner_id, statement, position
    ) values (
      'c5c5c5c5-c5c5-45c5-85c5-c5c5c5c5c5c5',
      'c1c1c1c1-c1c1-41c1-81c1-c1c1c1c1c1c1',
      '11111111-1111-4111-8111-111111111111',
      'Claim with two passages.',
      0
    );
    insert into public.claim_assessments (
      id, session_id, claim_id, owner_id, status, rationale
    ) values (
      'c6c6c6c6-c6c6-46c6-86c6-c6c6c6c6c6c6',
      'c1c1c1c1-c1c1-41c1-81c1-c1c1c1c1c1c1',
      'c5c5c5c5-c5c5-45c5-85c5-c5c5c5c5c5c5',
      '11111111-1111-4111-8111-111111111111',
      'supported',
      'Two passages.'
    );
    insert into public.claim_assessment_passages (
      assessment_id, passage_id, session_id
    ) values
      (
        'c6c6c6c6-c6c6-46c6-86c6-c6c6c6c6c6c6',
        'c3c3c3c3-c3c3-43c3-83c3-c3c3c3c3c3c3',
        'c1c1c1c1-c1c1-41c1-81c1-c1c1c1c1c1c1'
      ),
      (
        'c6c6c6c6-c6c6-46c6-86c6-c6c6c6c6c6c6',
        'c4c4c4c4-c4c4-44c4-84c4-c4c4c4c4c4c4',
        'c1c1c1c1-c1c1-41c1-81c1-c1c1c1c1c1c1'
      );
    execute 'set constraints all immediate';
    execute 'set constraints all deferred';
    execute 'set local role authenticated';
    delete from public.research_passages
    where id = 'c3c3c3c3-c3c3-43c3-83c3-c3c3c3c3c3c3';
    execute 'set constraints all immediate';
    execute 'reset role';
    perform pg_temp.record(
      'delete_one_of_two_passages_allowed',
      (
        select
          (select count(*) from public.research_passages where id = 'c3c3c3c3-c3c3-43c3-83c3-c3c3c3c3c3c3') = 0
          and (select count(*) from public.claim_assessment_passages where passage_id = 'c3c3c3c3-c3c3-43c3-83c3-c3c3c3c3c3c3') = 0
          and (select count(*) from public.research_passages where id = 'c4c4c4c4-c4c4-44c4-84c4-c4c4c4c4c4c4') = 1
          and (select count(*) from public.claim_assessment_passages where passage_id = 'c4c4c4c4-c4c4-44c4-84c4-c4c4c4c4c4c4') = 1
          and (select count(*) from public.claim_assessments where id = 'c6c6c6c6-c6c6-46c6-86c6-c6c6c6c6c6c6' and status = 'supported') = 1
      ),
      'one passage removed; assessment and remaining passage kept'
    );
  exception
    when others then
      execute 'reset role';
      perform pg_temp.record(
        'delete_one_of_two_passages_allowed',
        false,
        sqlstate || ' ' || sqlerrm
      );
  end;

  begin
    execute 'set constraints all deferred';
    insert into public.research_sessions (
      id, version, owner_id, owner_email, title, status, created_at, updated_at
    ) values (
      'd1d1d1d1-d1d1-41d1-81d1-d1d1d1d1d1d1',
      1,
      '11111111-1111-4111-8111-111111111111',
      'a.research-desk-test@example.invalid',
      'Status transition session',
      'open',
      now(),
      now()
    );
    insert into public.research_claims (
      id, session_id, owner_id, statement, position
    ) values (
      'd4d4d4d4-d4d4-44d4-84d4-d4d4d4d4d4d4',
      'd1d1d1d1-d1d1-41d1-81d1-d1d1d1d1d1d1',
      '11111111-1111-4111-8111-111111111111',
      'Claim awaiting evidence.',
      0
    );
    insert into public.claim_assessments (
      id, session_id, claim_id, owner_id, status, rationale
    ) values (
      'd5d5d5d5-d5d5-45d5-85d5-d5d5d5d5d5d5',
      'd1d1d1d1-d1d1-41d1-81d1-d1d1d1d1d1d1',
      'd4d4d4d4-d4d4-44d4-84d4-d4d4d4d4d4d4',
      '11111111-1111-4111-8111-111111111111',
      'unverified',
      'No passage yet.'
    );
    execute 'set constraints all immediate';
    execute 'set constraints all deferred';
    update public.claim_assessments
    set status = 'supported'
    where id = 'd5d5d5d5-d5d5-45d5-85d5-d5d5d5d5d5d5';
    execute 'set constraints all immediate';
    perform pg_temp.record(
      'unverified_to_supported_without_passage_rejected',
      false,
      'status change succeeded without a passage'
    );
  exception
    when others then
      perform pg_temp.record(
        'unverified_to_supported_without_passage_rejected',
        sqlerrm like '%requires a same-session source passage%',
        sqlstate || ' ' || sqlerrm
      );
  end;

  begin
    execute 'set constraints all deferred';
    insert into public.research_sessions (
      id, version, owner_id, owner_email, title, status, created_at, updated_at
    ) values (
      'e1e1e1e1-e1e1-41e1-81e1-e1e1e1e1e1e1',
      1,
      '11111111-1111-4111-8111-111111111111',
      'a.research-desk-test@example.invalid',
      'Supported transition session',
      'open',
      now(),
      now()
    );
    insert into public.research_sources (
      id, session_id, owner_id, kind, source_tier, title
    ) values (
      'e2e2e2e2-e2e2-42e2-82e2-e2e2e2e2e2e2',
      'e1e1e1e1-e1e1-41e1-81e1-e1e1e1e1e1e1',
      '11111111-1111-4111-8111-111111111111',
      'official',
      'primary',
      'Transition source'
    );
    insert into public.research_passages (
      id, session_id, source_id, owner_id, body
    ) values (
      'e3e3e3e3-e3e3-43e3-83e3-e3e3e3e3e3e3',
      'e1e1e1e1-e1e1-41e1-81e1-e1e1e1e1e1e1',
      'e2e2e2e2-e2e2-42e2-82e2-e2e2e2e2e2e2',
      '11111111-1111-4111-8111-111111111111',
      'Passage added before the status change.'
    );
    insert into public.research_claims (
      id, session_id, owner_id, statement, position
    ) values (
      'e4e4e4e4-e4e4-44e4-84e4-e4e4e4e4e4e4',
      'e1e1e1e1-e1e1-41e1-81e1-e1e1e1e1e1e1',
      '11111111-1111-4111-8111-111111111111',
      'Claim that gains evidence.',
      0
    );
    insert into public.claim_assessments (
      id, session_id, claim_id, owner_id, status, rationale
    ) values (
      'e5e5e5e5-e5e5-45e5-85e5-e5e5e5e5e5e5',
      'e1e1e1e1-e1e1-41e1-81e1-e1e1e1e1e1e1',
      'e4e4e4e4-e4e4-44e4-84e4-e4e4e4e4e4e4',
      '11111111-1111-4111-8111-111111111111',
      'unverified',
      'Passage will be attached.'
    );
    execute 'set constraints all immediate';
    execute 'set constraints all deferred';
    insert into public.claim_assessment_passages (
      assessment_id, passage_id, session_id
    ) values (
      'e5e5e5e5-e5e5-45e5-85e5-e5e5e5e5e5e5',
      'e3e3e3e3-e3e3-43e3-83e3-e3e3e3e3e3e3',
      'e1e1e1e1-e1e1-41e1-81e1-e1e1e1e1e1e1'
    );
    update public.claim_assessments
    set status = 'supported'
    where id = 'e5e5e5e5-e5e5-45e5-85e5-e5e5e5e5e5e5';
    execute 'set constraints all immediate';
    perform pg_temp.record(
      'unverified_to_supported_with_passage_allowed',
      (
        select
          (select count(*) from public.claim_assessments where id = 'e5e5e5e5-e5e5-45e5-85e5-e5e5e5e5e5e5' and status = 'supported') = 1
          and (select count(*) from public.claim_assessment_passages where assessment_id = 'e5e5e5e5-e5e5-45e5-85e5-e5e5e5e5e5e5' and passage_id = 'e3e3e3e3-e3e3-43e3-83e3-e3e3e3e3e3e3') = 1
      ),
      'status changed after a same-session passage was attached'
    );
  exception
    when others then
      perform pg_temp.record(
        'unverified_to_supported_with_passage_allowed',
        false,
        sqlstate || ' ' || sqlerrm
      );
  end;

  begin
    update public.research_sessions
    set owner_id = '22222222-2222-4222-8222-222222222222'
    where id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
    perform pg_temp.record('owner_id_immutable', false, 'owner change succeeded');
  exception
    when others then
      perform pg_temp.record(
        'owner_id_immutable',
        sqlerrm like '%owner_id cannot be changed%',
        sqlerrm
      );
  end;

  begin
    update public.research_sessions
    set owner_email = 'b.research-desk-test@example.invalid'
    where id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
    perform pg_temp.record('owner_email_immutable', false, 'email change succeeded');
  exception
    when others then
      perform pg_temp.record(
        'owner_email_immutable',
        sqlerrm like '%owner_email cannot be changed%',
        sqlerrm
      );
  end;

  begin
    update public.research_sources
    set session_id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'
    where id = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';
    perform pg_temp.record('session_id_move_rejected', false, 'session move succeeded');
  exception
    when others then
      perform pg_temp.record(
        'session_id_move_rejected',
        sqlerrm like '%session_id cannot be moved%',
        sqlerrm
      );
  end;

  begin
    update public.editorial_memory
    set session_id = null
    where id = '12121212-1212-4121-8121-121212121212';
    perform pg_temp.record('memory_detach_null_allowed', true, 'session link cleared');
  exception
    when others then
      perform pg_temp.record('memory_detach_null_allowed', false, sqlstate || ' ' || sqlerrm);
  end;

  begin
    update public.editorial_memory
    set session_id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'
    where id = '12121212-1212-4121-8121-121212121212';
    perform pg_temp.record('memory_move_rejected', false, 'move succeeded');
  exception
    when others then
      perform pg_temp.record(
        'memory_move_rejected',
        sqlerrm like '%session_id cannot be moved%',
        sqlerrm
      );
  end;

  begin
    perform pg_temp.act(
      '11111111-1111-4111-8111-111111111111',
      'a.research-desk-test@example.invalid',
      'service_role'
    );
    execute 'set local role service_role';
    insert into public.research_sessions (
      id, version, owner_id, owner_email, title, status, created_at, updated_at
    ) values (
      '28282828-2828-4282-8282-282828282828',
      1,
      '11111111-1111-4111-8111-111111111111',
      'a.research-desk-test@example.invalid',
      'Service role insert',
      'open',
      now(),
      now()
    );
    execute 'reset role';
    perform pg_temp.record('service_role_trigger_denied', false, 'insert succeeded');
  exception
    when insufficient_privilege then
      execute 'reset role';
      perform pg_temp.record('service_role_trigger_denied', true, sqlerrm);
    when others then
      execute 'reset role';
      perform pg_temp.record(
        'service_role_trigger_denied',
        sqlerrm like '%service role cannot write%',
        sqlerrm
      );
  end;

  perform pg_temp.act(
    '11111111-1111-4111-8111-111111111111',
    'a.research-desk-test@example.invalid',
    'authenticated'
  );

  begin
    execute 'set local role anon';
    perform 1 from public.research_sessions;
    perform pg_temp.record('anon_select_denied', false, 'anon read succeeded');
    execute 'reset role';
  exception
    when insufficient_privilege then
      execute 'reset role';
      perform pg_temp.record('anon_select_denied', true, sqlerrm);
    when others then
      execute 'reset role';
      perform pg_temp.record('anon_select_denied', false, sqlstate || ' ' || sqlerrm);
  end;

  begin
    execute 'set local role service_role';
    perform 1 from public.research_sessions;
    perform pg_temp.record('service_role_select_denied', false, 'service role read succeeded');
    execute 'reset role';
  exception
    when insufficient_privilege then
      execute 'reset role';
      perform pg_temp.record('service_role_select_denied', true, sqlerrm);
    when others then
      execute 'reset role';
      perform pg_temp.record('service_role_select_denied', false, sqlstate || ' ' || sqlerrm);
  end;

  begin
    execute 'set local role authenticated';
    perform pg_temp.act(
      '11111111-1111-4111-8111-111111111111',
      'a.research-desk-test@example.invalid',
      'authenticated'
    );
    select count(*) into seen
    from public.research_sessions
    where id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
    execute 'reset role';
    perform pg_temp.record('owner_select_allowed', seen = 1, 'visible rows ' || seen);
  exception
    when others then
      execute 'reset role';
      perform pg_temp.record('owner_select_allowed', false, sqlstate || ' ' || sqlerrm);
  end;

  begin
    execute 'set local role authenticated';
    perform pg_temp.act(
      '22222222-2222-4222-8222-222222222222',
      'b.research-desk-test@example.invalid',
      'authenticated'
    );
    select count(*) into seen
    from public.research_sessions
    where id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
    execute 'reset role';
    perform pg_temp.record('other_user_select_hidden', seen = 0, 'visible rows ' || seen);
  exception
    when others then
      execute 'reset role';
      perform pg_temp.record('other_user_select_hidden', false, sqlstate || ' ' || sqlerrm);
  end;

  begin
    execute 'set local role authenticated';
    perform pg_temp.act(
      '22222222-2222-4222-8222-222222222222',
      'b.research-desk-test@example.invalid',
      'authenticated'
    );
    update public.research_sessions
    set title = 'taken'
    where id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
    get diagnostics seen = row_count;
    execute 'reset role';
    perform pg_temp.record('other_user_update_hidden', seen = 0, 'updated rows ' || seen);
  exception
    when others then
      execute 'reset role';
      perform pg_temp.record('other_user_update_hidden', false, sqlstate || ' ' || sqlerrm);
  end;

  begin
    execute 'set local role authenticated';
    perform pg_temp.act(
      '22222222-2222-4222-8222-222222222222',
      'b.research-desk-test@example.invalid',
      'authenticated'
    );
    delete from public.research_sessions
    where id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
    get diagnostics seen = row_count;
    execute 'reset role';
    perform pg_temp.record('other_user_delete_hidden', seen = 0, 'deleted rows ' || seen);
  exception
    when others then
      execute 'reset role';
      perform pg_temp.record('other_user_delete_hidden', false, sqlstate || ' ' || sqlerrm);
  end;

  begin
    execute 'set local role authenticated';
    perform pg_temp.act(
      '22222222-2222-4222-8222-222222222222',
      'b.research-desk-test@example.invalid',
      'authenticated'
    );
    insert into public.research_sessions (
      id, version, owner_id, owner_email, title, status, created_at, updated_at
    ) values (
      '29292929-2929-4292-8292-292929292929',
      1,
      '11111111-1111-4111-8111-111111111111',
      'a.research-desk-test@example.invalid',
      'Forged owner',
      'open',
      now(),
      now()
    );
    perform pg_temp.record('other_user_insert_denied', false, 'forged insert succeeded');
    execute 'reset role';
  exception
    when insufficient_privilege then
      execute 'reset role';
      perform pg_temp.record('other_user_insert_denied', true, sqlerrm);
    when others then
      execute 'reset role';
      perform pg_temp.record(
        'other_user_insert_denied',
        sqlerrm like '%owner_id must be the signed-in user%'
          or sqlerrm like '%row-level security%',
        sqlerrm
      );
  end;

  execute 'reset role';
end;
$$;

do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'research_sessions',
    'research_sources',
    'research_passages',
    'research_claims',
    'claim_assessments',
    'research_reports',
    'research_drafts',
    'editorial_tasks',
    'editorial_style_profiles',
    'editorial_memory',
    'seo_observations'
  ]
  loop
    perform pg_temp.record(
      'anon_no_table_' || tbl,
      not has_table_privilege('anon', 'public.' || tbl, 'select')
        and not has_table_privilege('anon', 'public.' || tbl, 'insert')
        and not has_table_privilege('anon', 'public.' || tbl, 'update')
        and not has_table_privilege('anon', 'public.' || tbl, 'delete')
        and not has_table_privilege('anon', 'public.' || tbl, 'truncate'),
      tbl
    );
    perform pg_temp.record(
      'service_role_no_table_' || tbl,
      not has_table_privilege('service_role', 'public.' || tbl, 'select')
        and not has_table_privilege('service_role', 'public.' || tbl, 'insert')
        and not has_table_privilege('service_role', 'public.' || tbl, 'update')
        and not has_table_privilege('service_role', 'public.' || tbl, 'delete')
        and not has_table_privilege('service_role', 'public.' || tbl, 'truncate'),
      tbl
    );
    perform pg_temp.record(
      'authenticated_dml_' || tbl,
      has_table_privilege('authenticated', 'public.' || tbl, 'select')
        and has_table_privilege('authenticated', 'public.' || tbl, 'insert')
        and has_table_privilege('authenticated', 'public.' || tbl, 'update')
        and has_table_privilege('authenticated', 'public.' || tbl, 'delete')
        and not has_table_privilege('authenticated', 'public.' || tbl, 'truncate'),
      tbl
    );
  end loop;

  foreach tbl in array array[
    'claim_assessment_passages',
    'research_report_items',
    'research_draft_headlines'
  ]
  loop
    perform pg_temp.record(
      'anon_no_link_' || tbl,
      not has_table_privilege('anon', 'public.' || tbl, 'select')
        and not has_table_privilege('anon', 'public.' || tbl, 'insert')
        and not has_table_privilege('anon', 'public.' || tbl, 'update')
        and not has_table_privilege('anon', 'public.' || tbl, 'delete')
        and not has_table_privilege('anon', 'public.' || tbl, 'truncate'),
      tbl
    );
    perform pg_temp.record(
      'service_role_no_link_' || tbl,
      not has_table_privilege('service_role', 'public.' || tbl, 'select')
        and not has_table_privilege('service_role', 'public.' || tbl, 'insert')
        and not has_table_privilege('service_role', 'public.' || tbl, 'update')
        and not has_table_privilege('service_role', 'public.' || tbl, 'delete')
        and not has_table_privilege('service_role', 'public.' || tbl, 'truncate'),
      tbl
    );
    perform pg_temp.record(
      'authenticated_link_dml_' || tbl,
      has_table_privilege('authenticated', 'public.' || tbl, 'select')
        and has_table_privilege('authenticated', 'public.' || tbl, 'insert')
        and has_table_privilege('authenticated', 'public.' || tbl, 'delete')
        and not has_table_privilege('authenticated', 'public.' || tbl, 'update')
        and not has_table_privilege('authenticated', 'public.' || tbl, 'truncate'),
      tbl
    );
  end loop;

  perform pg_temp.record(
    'authenticated_trigger_execute',
    has_function_privilege('authenticated', 'public.research_enforce_owner()', 'execute')
      and has_function_privilege('authenticated', 'public.research_touch_updated_at()', 'execute')
      and has_function_privilege('authenticated', 'public.claim_assessment_requires_passage()', 'execute')
      and not has_function_privilege('anon', 'public.research_enforce_owner()', 'execute')
      and not has_function_privilege('service_role', 'public.research_enforce_owner()', 'execute'),
    'trigger functions'
  );
end;
$$;

do $$
declare
  failed text;
  total integer;
begin
  select count(*) into total from research_access_results;
  select string_agg(name || ': ' || detail, ' | ' order by name)
    into failed
  from research_access_results
  where not passed;
  if total <> 75 then
    raise exception 'Expected 75 database assertions, ran %', total;
  end if;
  if failed is not null then
    raise exception 'Research Desk database tests failed: %', failed;
  end if;
end;
$$;

rollback;
