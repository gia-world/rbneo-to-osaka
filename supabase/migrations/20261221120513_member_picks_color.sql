-- 멤버가 가입할 때 색(=자리)을 직접 고른다. join_class는 색을 주지 않고, choose_color로 고른다.
-- 고르기 전 멤버는 color가 비어 있다. 활동 중인 멤버끼리 색이 겹치지 않는 건 profiles_active_member_color가 막는다.

alter table public.profiles drop constraint member_has_color;
alter table public.profiles add constraint only_member_has_color check (role = 'member' or color is null);

-- 이름 확인 뒤 가입. 이미 가입했으면 지금 역할을 돌려준다.
-- 빠진 멤버가 있으면 교체로 들어온 것이므로 들어온 주부터 달성률을 센다. 처음 6명은 1주차부터.
create or replace function public.join_class(p_code text, p_name text) returns public.app_role
language plpgsql security definer set search_path = ''
as $$
declare
  inv public.invites;
  me public.profiles;
  v_start smallint := 1;
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;

  select * into me from public.profiles where id = auth.uid();
  if found then
    if me.status = 'active' then return me.role; end if;
    raise exception 'left_member';
  end if;

  perform pg_advisory_xact_lock(hashtext('join_class'));  -- 7번째가 동시에 들어오는 것 방지

  select * into inv from public.invites where code = p_code and active;
  if not found then raise exception 'invalid_invite'; end if;
  if not public.is_open() then raise exception 'app_closed'; end if;
  if p_name is null or p_name !~ '^[가-힣]{2,4}$' then raise exception 'invalid_name'; end if;
  if inv.max_active is not null and (
    select count(*) from public.profiles p where p.role = inv.role and p.status = 'active'
  ) >= inv.max_active then
    raise exception 'class_full';
  end if;

  if inv.role = 'member' and exists (
    select 1 from public.profiles p where p.role = 'member' and p.status = 'left'
  ) then
    v_start := least(12, greatest(1, public.week_of(public.kst_today())));
  end if;

  insert into public.profiles (id, name, role, start_week)
  values (auth.uid(), p_name, inv.role, v_start);
  return inv.role;
end $$;

-- 색 고르기 (멤버, 아직 색이 없을 때만). 다른 활동 중인 멤버가 먼저 골랐으면 color_taken.
create function public.choose_color(p_color smallint) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  me public.profiles;
begin
  select * into me from public.profiles where id = auth.uid() and status = 'active';
  if not found or me.role <> 'member' then raise exception 'not_found_or_not_allowed'; end if;
  if me.color is not null then raise exception 'color_already_chosen'; end if;
  if p_color is null or p_color not between 1 and 6 then raise exception 'color_taken'; end if;
  update public.profiles set color = p_color where id = me.id;
exception when unique_violation then
  raise exception 'color_taken';
end $$;

revoke execute on function public.choose_color(smallint) from public, anon;
grant execute on function public.choose_color(smallint) to authenticated;
