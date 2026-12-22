-- 초대 링크 대신 관리자 승인으로 가입한다.
-- 카카오로 로그인한 사람은 프로필이 없으면 "승인 대기". 관리자가 approve_user로 역할을 정해 두면
-- 그 사람이 앱에서 이름을 확인할 때(join_approved) 프로필이 생긴다.
-- 승인 대기인 사람은 프로필이 없어서 my_role()이 null이고, 모든 RLS 정책에 막혀 아무것도 읽거나 쓸 수 없다.

-- 1. 승인 ---------------------------------------------------------------
create table public.approvals (
  user_id uuid primary key references auth.users (id) on delete cascade,
  role public.app_role not null,
  approved_at timestamptz not null default now()
);
alter table public.approvals enable row level security;
-- 정책을 두지 않는다: 앱(anon, authenticated)에서는 읽지도 쓰지도 못하고 아래 함수로만 다룬다.
revoke all on public.approvals from anon, authenticated;

-- 관리자가 SQL로 부른다: select public.approve_user('<auth.users id>', 'staff');
-- 같은 사람을 다시 부르면 역할만 바꾼다. 이미 들어온 사람(프로필 있음)은 already_joined.
create function public.approve_user(p_user_id uuid, p_role public.app_role default 'staff')
returns public.app_role
language plpgsql security definer set search_path = ''
as $$
begin
  if not exists (select 1 from auth.users where id = p_user_id) then
    raise exception 'user_not_found';
  end if;
  if exists (select 1 from public.profiles where id = p_user_id) then
    raise exception 'already_joined';
  end if;
  insert into public.approvals (user_id, role) values (p_user_id, p_role)
  on conflict (user_id) do update set role = excluded.role, approved_at = now();
  return p_role;
end $$;

-- 로그인한 사람의 승인된 역할 (승인 전이면 null). 이름 확인 화면을 보여줄지 정할 때 쓴다.
create function public.my_approval() returns public.app_role
language sql stable security definer set search_path = ''
as $$ select role from public.approvals where user_id = auth.uid() $$;

-- 승인된 사람이 이름을 확인하고 들어온다. 이미 들어왔으면 지금 역할을 돌려준다.
-- 멤버로 승인됐으면 join_class처럼 6명 제한과 교체 멤버의 시작 주를 따르고, 색은 그 뒤에 고른다.
create function public.join_approved(p_name text) returns public.app_role
language plpgsql security definer set search_path = ''
as $$
declare
  me public.profiles;
  v_role public.app_role;
  v_start smallint := 1;
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;

  select * into me from public.profiles where id = auth.uid();
  if found then
    if me.status = 'active' then return me.role; end if;
    raise exception 'left_member';
  end if;

  select role into v_role from public.approvals where user_id = auth.uid();
  if not found then raise exception 'not_approved'; end if;
  if not public.is_open() then raise exception 'app_closed'; end if;
  if p_name is null or p_name !~ '^[가-힣]{2,4}$' then raise exception 'invalid_name'; end if;

  perform pg_advisory_xact_lock(hashtext('join_class'));  -- 멤버 7번째가 동시에 들어오는 것 방지

  if v_role = 'member' then
    if (select count(*) from public.profiles p where p.role = 'member' and p.status = 'active') >= 6 then
      raise exception 'class_full';
    end if;
    if exists (select 1 from public.profiles p where p.role = 'member' and p.status = 'left') then
      v_start := least(12, greatest(1, public.week_of(public.kst_today())));
    end if;
  end if;

  insert into public.profiles (id, name, role, start_week)
  values (auth.uid(), p_name, v_role, v_start);
  return v_role;
end $$;

revoke execute on function public.approve_user(uuid, public.app_role) from public, anon, authenticated;
revoke execute on function public.my_approval(), public.join_approved(text) from public, anon;
grant execute on function public.my_approval(), public.join_approved(text) to authenticated;

-- 2. 초대 링크는 모두 끈다 (행은 남긴다). 예전 링크로 들어오면 앱이 로그인 화면으로 보낸다.
update public.invites set active = false;
