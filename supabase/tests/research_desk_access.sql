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
  failed text;
  total integer;
begin
  select count(*) into total from research_access_results;
  select string_agg(name || ': ' || detail, ' | ' order by name)
    into failed
  from research_access_results
  where not passed;
  if total <> 27 then
    raise exception 'Expected 27 database assertions, ran %', total;
  end if;
  if failed is not null then
    raise exception 'Research Desk database tests failed: %', failed;
  end if;
end;
$$;

rollback;
