-- Driver CRM core schema (Phase 1). See docs/adr/0002 and 0004.
-- Every table: RLS on, no access for anon, policies for authenticated only.

create extension if not exists pg_trgm with schema extensions;

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
create type public.member_role as enum ('owner', 'admin', 'recruiter');
create type public.status_category as enum ('open', 'won', 'lost');
create type public.driver_type as enum ('owner_operator', 'company_driver', 'unknown');
create type public.cdl_class as enum ('A', 'B', 'none', 'unknown');
create type public.load_type as enum ('amazon_only', 'power_only', 'mixed', 'unknown');
create type public.activity_kind as enum (
  'created', 'imported', 're_applied', 'restored', 'deleted',
  'status_changed', 'assigned', 'carrier_changed', 'follow_up_set', 'contacted',
  'field_updated', 'note', 'call', 'sms'
);
create type public.pill_color as enum (
  'stone', 'fog', 'blue', 'mint', 'peach', 'green', 'lavender', 'sky', 'gold', 'rose', 'danger'
);

-- ---------------------------------------------------------------------------
-- Generic triggers
-- ---------------------------------------------------------------------------
create function private.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- ---------------------------------------------------------------------------
-- Workspaces, profiles, memberships, invitations
-- ---------------------------------------------------------------------------
create table public.workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 80),
  timezone text not null default 'America/Chicago'
    check (timezone ~ '^[A-Za-z]+(/[A-Za-z0-9_+-]+)+$'),
  screenshot_retention_days int not null default 15
    check (screenshot_retention_days between 1 and 365),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger workspaces_touch before update on public.workspaces
  for each row execute function private.touch_updated_at();

create table public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '' check (char_length(full_name) <= 120),
  email text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger profiles_touch before update on public.profiles
  for each row execute function private.touch_updated_at();

create function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (user_id, full_name, email)
  values (new.id, left(coalesce(new.raw_user_meta_data ->> 'full_name', ''), 120), coalesce(new.email, ''))
  on conflict (user_id) do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function private.handle_new_user();

create function private.handle_user_email_change() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.profiles set email = coalesce(new.email, '') where user_id = new.id;
  return new;
end $$;
create trigger on_auth_user_email_changed after update of email on auth.users
  for each row execute function private.handle_user_email_change();

create table public.memberships (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role public.member_role not null default 'recruiter',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, user_id),
  -- Lets the API embed profile (name, email) in membership queries.
  constraint memberships_profile_fk foreign key (user_id) references public.profiles (user_id) on delete cascade
);
create index memberships_user_idx on public.memberships (user_id);
create trigger memberships_touch before update on public.memberships
  for each row execute function private.touch_updated_at();

create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  email text not null check (email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' and char_length(email) <= 254),
  role public.member_role not null default 'recruiter' check (role <> 'owner'),
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  expires_at timestamptz not null,
  invited_by uuid references auth.users (id) on delete set null,
  accepted_at timestamptz,
  accepted_by uuid references auth.users (id) on delete set null,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);
create unique index invitations_one_pending_per_email
  on public.invitations (workspace_id, lower(email))
  where accepted_at is null and revoked_at is null;

-- ---------------------------------------------------------------------------
-- Membership helpers used by RLS (security definer: they read memberships
-- without re-entering memberships' own policies; fixed empty search_path).
-- ---------------------------------------------------------------------------
create function private.is_member(ws uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.memberships m
    where m.workspace_id = ws and m.user_id = (select auth.uid())
  );
$$;

create function private.my_workspace_ids() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select m.workspace_id from public.memberships m where m.user_id = (select auth.uid());
$$;

create function private.has_role(ws uuid, roles public.member_role[]) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.memberships m
    where m.workspace_id = ws and m.user_id = (select auth.uid()) and m.role = any (roles)
  );
$$;

create function private.shares_workspace(other uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
    from public.memberships mine
    join public.memberships theirs on theirs.workspace_id = mine.workspace_id
    where mine.user_id = (select auth.uid()) and theirs.user_id = other
  );
$$;

revoke all on function private.is_member(uuid) from public;
revoke all on function private.my_workspace_ids() from public;
grant execute on function private.my_workspace_ids() to authenticated;
revoke all on function private.has_role(uuid, public.member_role[]) from public;
revoke all on function private.shares_workspace(uuid) from public;
grant execute on function private.is_member(uuid) to authenticated;
grant execute on function private.has_role(uuid, public.member_role[]) to authenticated;
grant execute on function private.shares_workspace(uuid) to authenticated;

-- Guard: a workspace always keeps at least one owner, and only owners can
-- create or remove owners. Service role (no auth.uid()) bypasses the role check.
create function private.guard_membership_change() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := (select auth.uid());
  ws uuid := coalesce(new.workspace_id, old.workspace_id);
  remaining int;
begin
  if actor is not null
     and ((tg_op <> 'INSERT' and old.role = 'owner') or (tg_op <> 'DELETE' and new.role = 'owner'))
     and not private.has_role(ws, array['owner']::public.member_role[]) then
    raise exception 'Only an owner can change owner memberships' using errcode = '42501';
  end if;

  if tg_op = 'UPDATE' and new.workspace_id <> old.workspace_id then
    raise exception 'Membership workspace cannot change' using errcode = '42501';
  end if;

  if tg_op in ('UPDATE', 'DELETE') and old.role = 'owner'
     and (tg_op = 'DELETE' or new.role <> 'owner') then
    select count(*) into remaining from public.memberships
    where workspace_id = old.workspace_id and role = 'owner' and id <> old.id;
    if remaining = 0 then
      raise exception 'A workspace needs at least one owner' using errcode = '23514';
    end if;
  end if;

  return coalesce(new, old);
end $$;
create trigger memberships_guard before insert or update or delete on public.memberships
  for each row execute function private.guard_membership_change();

-- ---------------------------------------------------------------------------
-- Carriers and statuses (per workspace, editable by admins)
-- ---------------------------------------------------------------------------
create table public.carriers (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 80),
  is_active boolean not null default true,
  position int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, id)
);
create unique index carriers_name_unique on public.carriers (workspace_id, lower(name));
create trigger carriers_touch before update on public.carriers
  for each row execute function private.touch_updated_at();

create table public.statuses (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  label text not null check (char_length(btrim(label)) between 1 and 40),
  color public.pill_color not null default 'stone',
  position int not null,
  category public.status_category not null default 'open',
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, id)
);
create unique index statuses_label_unique on public.statuses (workspace_id, lower(label));
create unique index statuses_one_default on public.statuses (workspace_id) where is_default;
create index statuses_position_idx on public.statuses (workspace_id, position);
create trigger statuses_touch before update on public.statuses
  for each row execute function private.touch_updated_at();

-- New workspaces start with the standard pipeline and the three carriers.
create function private.init_workspace() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.statuses (workspace_id, label, color, position, category, is_default) values
    (new.id, 'New',              'stone',    10,  'open', true),
    (new.id, 'No response',      'fog',      20,  'open', false),
    (new.id, 'Texted',           'blue',     30,  'open', false),
    (new.id, 'Answered',         'mint',     40,  'open', false),
    (new.id, 'Call later',       'peach',    50,  'open', false),
    (new.id, 'Interested',       'green',    60,  'open', false),
    (new.id, 'Application sent', 'lavender', 70,  'open', false),
    (new.id, 'Drug test',        'sky',      80,  'open', false),
    (new.id, 'Hired',            'gold',     90,  'won',  false),
    (new.id, 'Not interested',   'rose',     100, 'lost', false),
    (new.id, 'Rejected',         'danger',   110, 'lost', false);
  insert into public.carriers (workspace_id, name, position) values
    (new.id, '2131 Transportation', 10),
    (new.id, 'AKM', 20),
    (new.id, 'C&D Small', 30);
  return new;
end $$;
create trigger workspaces_init after insert on public.workspaces
  for each row execute function private.init_workspace();

-- ---------------------------------------------------------------------------
-- Drivers
-- ---------------------------------------------------------------------------
create table public.drivers (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  full_name text not null default '' check (char_length(full_name) <= 120),
  phone_e164 text check (phone_e164 ~ '^\+1[2-9][0-9]{2}[2-9][0-9]{6}$'),
  phone_raw text not null default '' check (char_length(phone_raw) <= 60),
  email text check (char_length(email) <= 254 and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  driver_type public.driver_type not null default 'unknown',
  cdl_class public.cdl_class not null default 'unknown',
  load_type public.load_type not null default 'unknown',
  experience text not null default '' check (char_length(experience) <= 200),
  experience_months int check (experience_months between 0 and 720),
  location text not null default '' check (char_length(location) <= 200),
  state char(2) check (state ~ '^[A-Z]{2}$'),
  equipment text not null default '' check (char_length(equipment) <= 200),
  notes text not null default '' check (char_length(notes) <= 10000),
  status_id uuid not null,
  recruiter_id uuid,
  carrier_id uuid,
  source text not null default '' check (char_length(source) <= 120),
  last_contacted_at timestamptz,
  follow_up_on date,
  search_text text generated always as (
    lower(
      full_name || ' ' ||
      coalesce(regexp_replace(phone_e164, '[^0-9]', '', 'g'), '') || ' ' ||
      regexp_replace(phone_raw, '[^0-9]', '', 'g') || ' ' ||
      coalesce(email, '') || ' ' ||
      location || ' ' ||
      left(notes, 2000)
    )
  ) stored,
  created_by uuid references auth.users (id) on delete set null,
  updated_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  unique (workspace_id, id),
  foreign key (workspace_id, status_id) references public.statuses (workspace_id, id) on delete restrict,
  foreign key (workspace_id, carrier_id) references public.carriers (workspace_id, id)
    on delete set null (carrier_id),
  foreign key (workspace_id, recruiter_id) references public.memberships (workspace_id, user_id)
    on delete set null (recruiter_id)
);

-- Dedup (ADR-0004): includes soft-deleted rows on purpose.
create unique index drivers_phone_unique on public.drivers (workspace_id, phone_e164)
  where phone_e164 is not null;
create unique index drivers_email_unique on public.drivers (workspace_id, lower(email))
  where email is not null;

-- Search & filters (ADR-0006).
create index drivers_search_trgm on public.drivers using gin (search_text extensions.gin_trgm_ops);
create index drivers_created_idx on public.drivers (workspace_id, created_at desc, id desc);
create index drivers_status_idx on public.drivers (workspace_id, status_id);
create index drivers_recruiter_idx on public.drivers (workspace_id, recruiter_id);
create index drivers_carrier_idx on public.drivers (workspace_id, carrier_id);
create index drivers_follow_up_idx on public.drivers (workspace_id, follow_up_on)
  where follow_up_on is not null and deleted_at is null;
create index drivers_contacted_idx on public.drivers (workspace_id, last_contacted_at desc nulls last);
create index drivers_name_idx on public.drivers (workspace_id, lower(full_name), id);

-- Audit columns come from the session, never from the client.
create function private.drivers_before_write() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := (select auth.uid());
begin
  if tg_op = 'INSERT' then
    new.created_by := coalesce(actor, new.created_by);
    new.updated_by := coalesce(actor, new.updated_by);
    new.created_at := now();
  else
    if new.workspace_id <> old.workspace_id then
      raise exception 'Driver workspace cannot change' using errcode = '42501';
    end if;
    new.created_by := old.created_by;
    new.created_at := old.created_at;
    new.updated_by := coalesce(actor, new.updated_by);
    if (new.deleted_at is distinct from old.deleted_at) and actor is not null
       and not private.has_role(new.workspace_id, array['owner', 'admin']::public.member_role[]) then
      raise exception 'Only admins can delete or restore drivers' using errcode = '42501';
    end if;
  end if;
  new.updated_at := now();
  return new;
end $$;
create trigger drivers_before_write before insert or update on public.drivers
  for each row execute function private.drivers_before_write();

-- ---------------------------------------------------------------------------
-- Activities: append-only history. System events are written by triggers.
-- ---------------------------------------------------------------------------
create table public.activities (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null,
  driver_id uuid not null,
  actor_id uuid references auth.users (id) on delete set null,
  kind public.activity_kind not null,
  payload jsonb not null default '{}'::jsonb
    check (jsonb_typeof(payload) = 'object' and pg_column_size(payload) <= 16384),
  created_at timestamptz not null default now(),
  foreign key (workspace_id, driver_id) references public.drivers (workspace_id, id) on delete cascade
);
create index activities_driver_idx on public.activities (driver_id, created_at desc);
create index activities_workspace_idx on public.activities (workspace_id, created_at desc);

create function private.drivers_log_activity() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := (select auth.uid());
begin
  if tg_op = 'INSERT' then
    insert into public.activities (workspace_id, driver_id, actor_id, kind, payload)
    values (new.workspace_id, new.id, actor, 'created',
            jsonb_build_object('source', new.source, 'status_id', new.status_id));
    return new;
  end if;

  if new.status_id is distinct from old.status_id then
    insert into public.activities (workspace_id, driver_id, actor_id, kind, payload)
    values (new.workspace_id, new.id, actor, 'status_changed',
            jsonb_build_object('from', old.status_id, 'to', new.status_id));
  end if;
  if new.recruiter_id is distinct from old.recruiter_id then
    insert into public.activities (workspace_id, driver_id, actor_id, kind, payload)
    values (new.workspace_id, new.id, actor, 'assigned',
            jsonb_build_object('from', old.recruiter_id, 'to', new.recruiter_id));
  end if;
  if new.carrier_id is distinct from old.carrier_id then
    insert into public.activities (workspace_id, driver_id, actor_id, kind, payload)
    values (new.workspace_id, new.id, actor, 'carrier_changed',
            jsonb_build_object('from', old.carrier_id, 'to', new.carrier_id));
  end if;
  if new.follow_up_on is distinct from old.follow_up_on then
    insert into public.activities (workspace_id, driver_id, actor_id, kind, payload)
    values (new.workspace_id, new.id, actor, 'follow_up_set',
            jsonb_build_object('from', old.follow_up_on, 'to', new.follow_up_on));
  end if;
  if new.last_contacted_at is distinct from old.last_contacted_at and new.last_contacted_at is not null then
    insert into public.activities (workspace_id, driver_id, actor_id, kind, payload)
    values (new.workspace_id, new.id, actor, 'contacted',
            jsonb_build_object('at', new.last_contacted_at));
  end if;
  if new.deleted_at is distinct from old.deleted_at then
    insert into public.activities (workspace_id, driver_id, actor_id, kind, payload)
    values (new.workspace_id, new.id, actor,
            case when new.deleted_at is null then 'restored' else 'deleted' end, '{}'::jsonb);
  end if;
  if (new.full_name, new.phone_e164, new.email, new.driver_type, new.cdl_class, new.load_type,
      new.experience, new.location, new.state, new.equipment, new.notes, new.source)
     is distinct from
     (old.full_name, old.phone_e164, old.email, old.driver_type, old.cdl_class, old.load_type,
      old.experience, old.location, old.state, old.equipment, old.notes, old.source) then
    insert into public.activities (workspace_id, driver_id, actor_id, kind, payload)
    values (new.workspace_id, new.id, actor, 'field_updated',
            jsonb_build_object('fields', (
              select coalesce(jsonb_agg(key), '[]'::jsonb)
              from jsonb_each(to_jsonb(new)) n
              join jsonb_each(to_jsonb(old)) o using (key)
              where n.value is distinct from o.value
                and key in ('full_name', 'phone_e164', 'email', 'driver_type', 'cdl_class',
                            'load_type', 'experience', 'location', 'state', 'equipment',
                            'notes', 'source')
            )));
  end if;
  return new;
end $$;
create trigger drivers_log_activity after insert or update on public.drivers
  for each row execute function private.drivers_log_activity();

-- ---------------------------------------------------------------------------
-- Saved views
-- ---------------------------------------------------------------------------
create table public.saved_views (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 60),
  filters jsonb not null default '{}'::jsonb check (jsonb_typeof(filters) = 'object'),
  sort jsonb not null default '{}'::jsonb check (jsonb_typeof(sort) = 'object'),
  is_shared boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index saved_views_user_idx on public.saved_views (workspace_id, user_id);
create trigger saved_views_touch before update on public.saved_views
  for each row execute function private.touch_updated_at();

-- ---------------------------------------------------------------------------
-- Grants: nothing for anon; authenticated goes through RLS.
-- ---------------------------------------------------------------------------
revoke all on all tables in schema public from anon;
revoke all on all functions in schema public from anon;
alter default privileges in schema public revoke all on tables from anon;
alter default privileges in schema public revoke all on functions from anon;

-- Explicit grants (hosted projects may not auto-expose new tables). RLS still
-- decides which rows each signed-in user can touch.
grant select, insert, update, delete on all tables in schema public to authenticated;
grant all on all tables in schema public to service_role;

-- Column-level: users may only edit their own display name.
revoke update on public.profiles from authenticated;
grant update (full_name) on public.profiles to authenticated;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.workspaces enable row level security;
alter table public.profiles enable row level security;
alter table public.memberships enable row level security;
alter table public.invitations enable row level security;
alter table public.carriers enable row level security;
alter table public.statuses enable row level security;
alter table public.drivers enable row level security;
alter table public.activities enable row level security;
alter table public.saved_views enable row level security;

-- workspaces
create policy workspaces_select on public.workspaces for select to authenticated
  using (id in (select private.my_workspace_ids()));
create policy workspaces_update on public.workspaces for update to authenticated
  using ((select private.has_role(id, array['owner', 'admin']::public.member_role[])))
  with check ((select private.has_role(id, array['owner', 'admin']::public.member_role[])));

-- profiles
create policy profiles_select on public.profiles for select to authenticated
  using (user_id = (select auth.uid()) or (select private.shares_workspace(user_id)));
create policy profiles_update on public.profiles for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- memberships: members see the team; owners/admins manage it (owner rules in trigger).
-- Inserts happen only through invitation acceptance (service role).
create policy memberships_select on public.memberships for select to authenticated
  using (workspace_id in (select private.my_workspace_ids()));
create policy memberships_update on public.memberships for update to authenticated
  using ((select private.has_role(workspace_id, array['owner', 'admin']::public.member_role[])))
  with check ((select private.has_role(workspace_id, array['owner', 'admin']::public.member_role[])));
create policy memberships_delete on public.memberships for delete to authenticated
  using ((select private.has_role(workspace_id, array['owner', 'admin']::public.member_role[])));

-- invitations
create policy invitations_select on public.invitations for select to authenticated
  using ((select private.has_role(workspace_id, array['owner', 'admin']::public.member_role[])));
create policy invitations_insert on public.invitations for insert to authenticated
  with check (
    (select private.has_role(workspace_id, array['owner', 'admin']::public.member_role[]))
    and invited_by = (select auth.uid()) and accepted_at is null and revoked_at is null
  );
create policy invitations_update on public.invitations for update to authenticated
  using ((select private.has_role(workspace_id, array['owner', 'admin']::public.member_role[])))
  with check ((select private.has_role(workspace_id, array['owner', 'admin']::public.member_role[])));

-- carriers & statuses
create policy carriers_select on public.carriers for select to authenticated
  using (workspace_id in (select private.my_workspace_ids()));
create policy carriers_write on public.carriers for all to authenticated
  using ((select private.has_role(workspace_id, array['owner', 'admin']::public.member_role[])))
  with check ((select private.has_role(workspace_id, array['owner', 'admin']::public.member_role[])));

create policy statuses_select on public.statuses for select to authenticated
  using (workspace_id in (select private.my_workspace_ids()));
create policy statuses_write on public.statuses for all to authenticated
  using ((select private.has_role(workspace_id, array['owner', 'admin']::public.member_role[])))
  with check ((select private.has_role(workspace_id, array['owner', 'admin']::public.member_role[])));

-- drivers: every member reads and edits; hard delete is admin-only.
create policy drivers_select on public.drivers for select to authenticated
  using (workspace_id in (select private.my_workspace_ids()));
create policy drivers_insert on public.drivers for insert to authenticated
  with check (workspace_id in (select private.my_workspace_ids()));
create policy drivers_update on public.drivers for update to authenticated
  using (workspace_id in (select private.my_workspace_ids()))
  with check (workspace_id in (select private.my_workspace_ids()));
create policy drivers_delete on public.drivers for delete to authenticated
  using ((select private.has_role(workspace_id, array['owner', 'admin']::public.member_role[])));

-- activities: read by members; users add only their own manual entries. No update/delete.
create policy activities_select on public.activities for select to authenticated
  using (workspace_id in (select private.my_workspace_ids()));
create policy activities_insert on public.activities for insert to authenticated
  with check (
    workspace_id in (select private.my_workspace_ids())
    and actor_id = (select auth.uid())
    and kind in ('note', 'call', 'sms')
  );

-- saved views: own views, plus shared views of the workspace.
create policy saved_views_select on public.saved_views for select to authenticated
  using (
    workspace_id in (select private.my_workspace_ids())
    and (user_id = (select auth.uid()) or is_shared)
  );
create policy saved_views_write on public.saved_views for all to authenticated
  using (user_id = (select auth.uid()) and workspace_id in (select private.my_workspace_ids()))
  with check (user_id = (select auth.uid()) and workspace_id in (select private.my_workspace_ids()));

-- ---------------------------------------------------------------------------
-- Realtime: live updates for the drivers grid and timelines (RLS applies).
-- ---------------------------------------------------------------------------
alter publication supabase_realtime add table public.drivers, public.activities;
