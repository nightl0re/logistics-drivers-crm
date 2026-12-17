-- LOCAL DEVELOPMENT SEED ONLY. Every person here is fictional:
-- phones use the reserved 555-01xx range, emails use the .test domain.
-- Logins (local only): owner@example.test / rita@example.test / sam@example.test, password "Password123".

do $$
declare
  ws uuid := '11111111-1111-1111-1111-111111111111';
  owner_id uuid := '22222222-0000-0000-0000-000000000001';
  rita_id uuid := '22222222-0000-0000-0000-000000000002';
  sam_id uuid := '22222222-0000-0000-0000-000000000003';
  u record;
begin
  for u in
    select * from (values
      (owner_id, 'owner@example.test', 'Olivia Owner (test)'),
      (rita_id, 'rita@example.test', 'Rita Recruiter (test)'),
      (sam_id, 'sam@example.test', 'Sam Recruiter (test)')
    ) as t(id, email, full_name)
  loop
    insert into auth.users (
      id, instance_id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, recovery_token, email_change_token_new, email_change,
      email_change_token_current, phone_change, phone_change_token, reauthentication_token
    ) values (
      u.id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', u.email,
      extensions.crypt('Password123', extensions.gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}', jsonb_build_object('full_name', u.full_name),
      now(), now(), '', '', '', '', '', '', '', ''
    );
    insert into auth.identities (id, user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at)
    values (gen_random_uuid(), u.id, u.id::text, 'email',
            jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true),
            now(), now(), now());
  end loop;

  insert into public.workspaces (id, name) values (ws, 'Recruiting team');
  insert into public.memberships (workspace_id, user_id, role) values
    (ws, owner_id, 'owner'), (ws, rita_id, 'recruiter'), (ws, sam_id, 'recruiter');
end $$;

-- 40 fake drivers spread across statuses, recruiters, carriers and sources.
with
  names(i, full_name) as (
    select row_number() over (), n from unnest(array[
      'Alex Sample', 'Jordan Testman', 'Casey Placeholder', 'Morgan Fakely', 'Riley Example',
      'Taylor Demo', 'Jamie Mockford', 'Drew Fixture', 'Avery Sampleton', 'Quinn Testwood',
      'Parker Stub', 'Reese Dummyer', 'Skyler Trial', 'Rowan Specimen', 'Hayden Proto',
      'Emerson Draft', 'Finley Sketch', 'Dakota Pilot', 'Sawyer Mockup', 'Kendall Bench',
      'Logan Rehearse', 'Charlie Seedling', 'Blake Testerson', 'Cameron Faux', 'Peyton Model',
      'Harper Sampleby', 'Jesse Trialson', 'Remy Fakeworth', 'Sage Demoski', 'Ellis Mockley',
      'River Testa', 'Phoenix Stubbs', 'Arden Example', 'Lane Fixtures', 'Shay Prototype',
      'Toby Sampleman', 'Marley Testfield', 'Robin Placeholder', 'Kai Demonstration', 'Noel Fakerson'
    ]) as n
  ),
  st as (select id, row_number() over (order by position) as rn from public.statuses
         where workspace_id = '11111111-1111-1111-1111-111111111111'),
  ca as (select id, row_number() over (order by position) as rn from public.carriers
         where workspace_id = '11111111-1111-1111-1111-111111111111')
insert into public.drivers (
  workspace_id, full_name, phone_e164, phone_raw, email, driver_type, cdl_class, load_type,
  experience, experience_months, location, state, equipment, notes, status_id, recruiter_id,
  carrier_id, source, last_contacted_at, follow_up_on, created_at
)
select
  '11111111-1111-1111-1111-111111111111',
  n.full_name,
  '+1' || (array['312','773','214','469','404','713','602','615'])[1 + n.i % 8] || '555' || lpad((100 + n.i)::text, 4, '0'),
  '(' || (array['312','773','214','469','404','713','602','615'])[1 + n.i % 8] || ') 555-' || lpad((100 + n.i)::text, 4, '0'),
  case when n.i % 4 = 0 then null else lower(replace(n.full_name, ' ', '.')) || '@example.test' end,
  (array['owner_operator','company_driver','unknown']::public.driver_type[])[1 + n.i % 3],
  (array['A','A','A','B','unknown']::public.cdl_class[])[1 + n.i % 5],
  (array['amazon_only','power_only','mixed','unknown']::public.load_type[])[1 + n.i % 4],
  (array['2 yrs OTR','6 months','5+ years','1 year regional','10 yrs','3 years'])[1 + n.i % 6],
  (array[24, 6, 60, 12, 120, 36])[1 + n.i % 6],
  (array['Chicago, IL','Dallas, TX','Atlanta, GA','Houston, TX','Phoenix, AZ','Nashville, TN','Gary, IN','Memphis, TN'])[1 + n.i % 8],
  (array['IL','TX','GA','TX','AZ','TN','IN','TN'])[1 + n.i % 8],
  (array['Own tractor','Tractor + 53'' dry van','No equipment','Tractor, no trailer'])[1 + n.i % 4],
  'Fake seed driver for local testing.',
  (select id from st where st.rn = 1 + (n.i % 11)),
  case when n.i % 5 = 0 then null
       when n.i % 2 = 0 then '22222222-0000-0000-0000-000000000002'::uuid
       else '22222222-0000-0000-0000-000000000003'::uuid end,
  case when n.i % 3 = 0 then null else (select id from ca where ca.rn = 1 + (n.i % 3)) end,
  (array['Facebook lead form','Indeed','Referral','Craigslist'])[1 + n.i % 4],
  case when n.i % 3 = 0 then null else now() - (n.i || ' hours')::interval end,
  case when n.i % 4 = 1 then (now() at time zone 'America/Chicago')::date + (n.i % 7 - 3)::int else null end,
  now() - (n.i * 7 || ' hours')::interval
from names n;
