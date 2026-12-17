-- Atomic status edits. Both run as the caller (security invoker), so the
-- admin-only write policies on public.statuses still apply.

create function public.set_default_status(p_status_id uuid)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_workspace uuid;
begin
  select workspace_id into v_workspace from public.statuses where id = p_status_id;
  if v_workspace is null then
    raise exception 'status not found' using errcode = 'P0002';
  end if;
  update public.statuses set is_default = false
   where workspace_id = v_workspace and is_default and id <> p_status_id;
  update public.statuses set is_default = true where id = p_status_id;
  if not found then
    raise exception 'not allowed' using errcode = '42501';
  end if;
end;
$$;

create function public.swap_status_positions(p_a uuid, p_b uuid)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_a public.statuses;
  v_b public.statuses;
begin
  select * into v_a from public.statuses where id = p_a;
  select * into v_b from public.statuses where id = p_b;
  if v_a.id is null or v_b.id is null or v_a.workspace_id <> v_b.workspace_id then
    raise exception 'status not found' using errcode = 'P0002';
  end if;
  update public.statuses set position = v_b.position where id = v_a.id;
  update public.statuses set position = v_a.position where id = v_b.id;
end;
$$;

revoke execute on function public.set_default_status(uuid) from public, anon;
revoke execute on function public.swap_status_positions(uuid, uuid) from public, anon;
grant execute on function public.set_default_status(uuid) to authenticated;
grant execute on function public.swap_status_positions(uuid, uuid) to authenticated;
