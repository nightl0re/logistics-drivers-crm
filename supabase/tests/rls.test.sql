-- RLS and integrity tests. Run with: npm run test:db
begin;
create extension if not exists pgtap with schema extensions;
select plan(32);

-- ---------------------------------------------------------------------------
-- Fixtures (as the postgres superuser)
-- ---------------------------------------------------------------------------
insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data)
values
  ('a0000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'owner-a@example.test', '{"full_name":"Owner A"}'),
  ('a0000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'admin-a@example.test', '{"full_name":"Admin A"}'),
  ('a0000000-0000-0000-0000-00000000000c', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'recruiter-a@example.test', '{"full_name":"Recruiter A"}'),
  ('b0000000-0000-0000-0000-00000000000c', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'recruiter-b@example.test', '{"full_name":"Recruiter B"}'),
  ('c0000000-0000-0000-0000-00000000000c', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'outsider@example.test', '{}');

insert into public.workspaces (id, name) values
  ('aaaaaaaa-0000-0000-0000-000000000000', 'Workspace A'),
  ('bbbbbbbb-0000-0000-0000-000000000000', 'Workspace B');

insert into public.memberships (workspace_id, user_id, role) values
  ('aaaaaaaa-0000-0000-0000-000000000000', 'a0000000-0000-0000-0000-00000000000a', 'owner'),
  ('aaaaaaaa-0000-0000-0000-000000000000', 'a0000000-0000-0000-0000-00000000000b', 'admin'),
  ('aaaaaaaa-0000-0000-0000-000000000000', 'a0000000-0000-0000-0000-00000000000c', 'recruiter'),
  ('bbbbbbbb-0000-0000-0000-000000000000', 'b0000000-0000-0000-0000-00000000000c', 'recruiter');

insert into public.drivers (id, workspace_id, full_name, phone_e164, email, status_id)
select 'dddddddd-0000-0000-0000-00000000000a', 'aaaaaaaa-0000-0000-0000-000000000000',
       'Test Driver A', '+13125550101', 'driver.a@example.test', s.id
from public.statuses s
where s.workspace_id = 'aaaaaaaa-0000-0000-0000-000000000000' and s.is_default;

-- A status id of workspace A, captured before impersonation (B cannot read it).
create temp table a_status_ids as
  select id from public.statuses where workspace_id = 'aaaaaaaa-0000-0000-0000-000000000000';
grant select on a_status_ids to authenticated;

create function pg_temp.rows_affected(q text) returns int language plpgsql as $$
declare n int;
begin
  execute q;
  get diagnostics n = row_count;
  return n;
end $$;

create function pg_temp.login(uid uuid) returns void language sql as $$
  select set_config('role', 'authenticated', true),
         set_config('request.jwt.claims',
                    json_build_object('sub', uid, 'role', 'authenticated')::text, true);
$$;

-- ---------------------------------------------------------------------------
-- Workspace setup triggers
-- ---------------------------------------------------------------------------
select is((select count(*)::int from public.statuses where workspace_id = 'aaaaaaaa-0000-0000-0000-000000000000'),
          11, 'new workspace gets the 11 default statuses');
select is((select count(*)::int from public.carriers where workspace_id = 'aaaaaaaa-0000-0000-0000-000000000000'),
          3, 'new workspace gets the 3 carriers');
select is((select count(*)::int from public.activities where driver_id = 'dddddddd-0000-0000-0000-00000000000a' and kind = 'created'),
          1, 'creating a driver writes a created activity');

-- ---------------------------------------------------------------------------
-- Anonymous users see nothing
-- ---------------------------------------------------------------------------
set local role anon;
select throws_ok($$ select count(*) from public.drivers $$, '42501', null, 'anon cannot read drivers');
reset role;

-- ---------------------------------------------------------------------------
-- Cross-workspace isolation: recruiter of B vs data of A
-- ---------------------------------------------------------------------------
select pg_temp.login('b0000000-0000-0000-0000-00000000000c');

select is((select count(*)::int from public.drivers where workspace_id = 'aaaaaaaa-0000-0000-0000-000000000000'),
          0, 'B recruiter cannot select A drivers');
select is((select count(*)::int from public.activities where workspace_id = 'aaaaaaaa-0000-0000-0000-000000000000'),
          0, 'B recruiter cannot select A activities');
select is((select count(*)::int from public.statuses where workspace_id = 'aaaaaaaa-0000-0000-0000-000000000000'),
          0, 'B recruiter cannot select A statuses');
select is((select count(*)::int from public.profiles where user_id = 'a0000000-0000-0000-0000-00000000000a'),
          0, 'B recruiter cannot see A profiles');
select is((select count(*)::int from public.workspaces), 1, 'B recruiter sees only workspace B');

select throws_ok(
  $$ insert into public.drivers (workspace_id, full_name, status_id)
     select 'aaaaaaaa-0000-0000-0000-000000000000', 'Injected', id from public.statuses limit 1 $$,
  '42501', null, 'B recruiter cannot insert into A');

select is(
  pg_temp.rows_affected($q$ update public.drivers set full_name = 'Hacked' where id = 'dddddddd-0000-0000-0000-00000000000a' $q$),
  0, 'B recruiter cannot update A drivers');

select is(
  pg_temp.rows_affected($q$ delete from public.drivers where id = 'dddddddd-0000-0000-0000-00000000000a' $q$),
  0, 'B recruiter cannot delete A drivers');

select throws_ok(
  $$ insert into public.drivers (workspace_id, full_name, status_id)
     values ('bbbbbbbb-0000-0000-0000-000000000000', 'Cross ref',
             (select id from a_status_ids limit 1)) $$,
  '23503', null, 'B cannot attach a status from workspace A');

reset role;

-- ---------------------------------------------------------------------------
-- Recruiter of A: works with drivers, cannot manage the team
-- ---------------------------------------------------------------------------
select pg_temp.login('a0000000-0000-0000-0000-00000000000c');

select is((select count(*)::int from public.drivers), 1, 'A recruiter sees A drivers');

select is(
  pg_temp.rows_affected($q$ update public.memberships set role = 'admin' where user_id = 'a0000000-0000-0000-0000-00000000000c' $q$),
  0, 'recruiter cannot change their own role');

select is(
  pg_temp.rows_affected($q$ delete from public.memberships where user_id = 'a0000000-0000-0000-0000-00000000000b' $q$),
  0, 'recruiter cannot remove a team member');

select throws_ok(
  $$ insert into public.invitations (workspace_id, email, token_hash, expires_at, invited_by)
     values ('aaaaaaaa-0000-0000-0000-000000000000', 'x@example.test', repeat('a', 64), now() + interval '1 day',
             'a0000000-0000-0000-0000-00000000000c') $$,
  '42501', null, 'recruiter cannot create invitations');

select throws_ok(
  $$ update public.drivers set deleted_at = now() where id = 'dddddddd-0000-0000-0000-00000000000a' $$,
  '42501', null, 'recruiter cannot soft-delete drivers');

update public.drivers
set status_id = (select id from public.statuses
                 where workspace_id = 'aaaaaaaa-0000-0000-0000-000000000000' and label = 'Texted')
where id = 'dddddddd-0000-0000-0000-00000000000a';

select is((select count(*)::int from public.activities
           where driver_id = 'dddddddd-0000-0000-0000-00000000000a' and kind = 'status_changed'
             and actor_id = 'a0000000-0000-0000-0000-00000000000c'),
          1, 'status change is logged with the acting user');

select is((select updated_by from public.drivers where id = 'dddddddd-0000-0000-0000-00000000000a'),
          'a0000000-0000-0000-0000-00000000000c'::uuid, 'updated_by comes from the session');

select lives_ok(
  $$ insert into public.activities (workspace_id, driver_id, actor_id, kind, payload)
     values ('aaaaaaaa-0000-0000-0000-000000000000', 'dddddddd-0000-0000-0000-00000000000a',
             'a0000000-0000-0000-0000-00000000000c', 'note', '{"text":"Called, will text back"}') $$,
  'recruiter can add a note');

select throws_ok(
  $$ insert into public.activities (workspace_id, driver_id, actor_id, kind)
     values ('aaaaaaaa-0000-0000-0000-000000000000', 'dddddddd-0000-0000-0000-00000000000a',
             'a0000000-0000-0000-0000-00000000000c', 'status_changed') $$,
  '42501', null, 'recruiter cannot forge system activities');

select is(
  pg_temp.rows_affected($q$ update public.activities set payload = '{}' $q$),
  0, 'activities cannot be edited');

select is(
  pg_temp.rows_affected($q$ delete from public.activities $q$),
  0, 'activities cannot be deleted');

select throws_ok(
  $$ insert into public.drivers (workspace_id, full_name, phone_e164, status_id)
     select 'aaaaaaaa-0000-0000-0000-000000000000', 'Same phone', '+13125550101', id
     from public.statuses where workspace_id = 'aaaaaaaa-0000-0000-0000-000000000000' and is_default $$,
  '23505', null, 'the same phone cannot exist twice in a workspace');

select throws_ok(
  $$ insert into public.drivers (workspace_id, full_name, email, status_id)
     select 'aaaaaaaa-0000-0000-0000-000000000000', 'Same email', 'DRIVER.A@example.test', id
     from public.statuses where workspace_id = 'aaaaaaaa-0000-0000-0000-000000000000' and is_default $$,
  '23505', null, 'the same email (any case) cannot exist twice in a workspace');

reset role;

-- ---------------------------------------------------------------------------
-- Admin and owner rules
-- ---------------------------------------------------------------------------
select pg_temp.login('a0000000-0000-0000-0000-00000000000b');
select throws_ok(
  $$ update public.memberships set role = 'owner' where user_id = 'a0000000-0000-0000-0000-00000000000c' $$,
  '42501', null, 'admin cannot make someone an owner');
reset role;

select pg_temp.login('a0000000-0000-0000-0000-00000000000a');
select throws_ok(
  $$ update public.memberships set role = 'admin' where user_id = 'a0000000-0000-0000-0000-00000000000a' $$,
  '23514', null, 'the last owner cannot demote themselves');
reset role;

-- ---------------------------------------------------------------------------
-- Status RPCs respect the same rules as direct writes
-- ---------------------------------------------------------------------------
select pg_temp.login('b0000000-0000-0000-0000-00000000000c');
select throws_ok(
  $$ select public.set_default_status((select id from a_status_ids order by id desc limit 1)) $$,
  'P0002', null, 'B recruiter cannot set the default status of A');
reset role;

select pg_temp.login('a0000000-0000-0000-0000-00000000000c');
select throws_ok(
  $$ select public.set_default_status((select id from a_status_ids order by id desc limit 1)) $$,
  '42501', null, 'recruiter cannot change the default status');
reset role;

select pg_temp.login('a0000000-0000-0000-0000-00000000000b');
select public.set_default_status((select id from a_status_ids order by id desc limit 1));
select is(
  (select array_agg(id) from public.statuses where workspace_id = 'aaaaaaaa-0000-0000-0000-000000000000' and is_default),
  (select array_agg(id) from (select id from a_status_ids order by id desc limit 1) t),
  'admin sets the default status, and only one status is default');
select lives_ok(
  $$ select public.swap_status_positions((select id from a_status_ids order by id limit 1),
                                         (select id from a_status_ids order by id desc limit 1)) $$,
  'admin can reorder statuses');
reset role;

select * from finish();
rollback;
