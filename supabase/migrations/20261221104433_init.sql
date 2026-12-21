-- 훈련 인증 보드: 첫 마이그레이션 (설계안)
-- 날짜는 모두 한국 시간 기준 date. 1주차 월요일 = 2026-12-07, 12주차 일요일(대회) = 2027-02-28.

-- 0. 타입 ---------------------------------------------------------------
create type public.app_role as enum ('member', 'coach', 'staff');
create type public.member_status as enum ('active', 'left');
create type public.homework_kind as enum ('required', 'optional', 'rest', 'race');
create type public.photo_kind as enum ('record', 'heart');

-- 1. 날짜 도우미 ------------------------------------------------------------
create function public.week_of(d date) returns smallint
language sql immutable set search_path = ''
as $$ select ((d - date '2026-12-07') / 7 + 1)::smallint $$;

create function public.kst_today() returns date
language sql stable set search_path = ''
as $$ select (now() at time zone 'Asia/Seoul')::date $$;

-- 2. 설정 (한 줄만) -------------------------------------------------------
create table public.app_settings (
  id smallint primary key default 1 check (id = 1),
  class_name text not null default 'MIZUNO RB-NEO',
  -- 달성률을 세기 시작하는 주차. 예전 기록이 다 올라오면 1로 바꾼다.
  achievement_start_week smallint not null default 3 check (achievement_start_week between 1 and 12),
  -- 이 날짜(한국 시간 0시)부터 보기 전용. 3월 3일까지 기록 가능, 앱 종료일은 3월 말.
  read_only_from date not null default '2027-03-04',
  updated_at timestamptz not null default now()
);
insert into public.app_settings default values;

-- 3. 사람 -----------------------------------------------------------------
create table public.invites (
  code text primary key default replace(gen_random_uuid()::text, '-', ''),
  role public.app_role not null,
  -- 이 역할로 동시에 있을 수 있는 최대 인원. null이면 제한 없음.
  max_active smallint check (max_active > 0),
  active boolean not null default true,
  created_at timestamptz not null default now()
);
insert into public.invites (role, max_active) values ('member', 6), ('coach', 1), ('staff', null);

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null check (name ~ '^[가-힣]{2,4}$'),
  role public.app_role not null,
  -- 멤버 색이자 자리 순서(1~6). 멤버만 있다.
  color smallint check (color between 1 and 6),
  -- 이 멤버의 달성률을 세기 시작하는 주차. 실제 시작 = greatest(설정값, start_week)
  start_week smallint not null default 1 check (start_week between 1 and 12),
  status public.member_status not null default 'active',
  joined_at timestamptz not null default now(),
  left_at timestamptz,
  constraint member_has_color check ((role = 'member') = (color is not null)),
  constraint left_has_time check ((status = 'left') = (left_at is not null))
);
create unique index profiles_active_member_color
  on public.profiles (color) where role = 'member' and status = 'active';

-- 4. 주차와 숙제 ----------------------------------------------------------
create table public.weeks (
  week smallint primary key check (week between 1 and 12),
  starts_on date generated always as (date '2026-12-07' + (week - 1) * 7) stored,
  ends_on date generated always as (date '2026-12-07' + (week - 1) * 7 + 6) stored,
  goal text not null default '',
  updated_at timestamptz not null default now()
);
insert into public.weeks (week) select generate_series(1, 12);

create table public.homework (
  id uuid primary key default gen_random_uuid(),
  date date not null check (date between '2026-12-07' and '2027-02-28'),
  week smallint not null generated always as (public.week_of(date)) stored references public.weeks (week),
  title text not null check (length(btrim(title)) between 1 and 100),
  description text not null default '',
  kind public.homework_kind not null,
  edited_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint homework_one_per_day unique (date) deferrable initially deferred,
  constraint race_only_on_race_day check ((kind = 'race') = (date = '2027-02-28'))
);

-- 5. 기록, 사진, 코멘트 ----------------------------------------------------
create table public.submissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete restrict,
  -- null이면 개인 러닝
  homework_id uuid references public.homework (id) on delete restrict,
  -- 실제로 뛴 날짜. 대체 여부는 homework.date와 비교해서 계산한다.
  run_date date not null check (run_date >= '2026-12-07'),
  distance_km numeric(5, 2) check (distance_km > 0 and distance_km < 1000),
  rpe smallint check (rpe between 1 and 10),
  memo text not null default '' check (length(memo) <= 2000),
  -- 연결할 때 숙제가 필수였는지. 나중에 선택·휴식으로 바뀌어도 완료로 계속 센다. 트리거가 채운다.
  counts_as_required boolean not null default false,
  -- 작성자가 이 기록의 코치 코멘트를 마지막으로 본 시각 (새 코멘트 점 표시용)
  coach_comment_seen_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint homework_needs_rpe check (homework_id is null or rpe is not null)
);
create unique index submissions_one_per_homework
  on public.submissions (user_id, homework_id) where homework_id is not null;
create index submissions_run_date on public.submissions (run_date);
create index submissions_homework on public.submissions (homework_id);

create table public.submission_photos (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null references public.submissions (id) on delete cascade,
  kind public.photo_kind not null,
  position smallint not null check (position between 1 and 5),
  path text not null unique,
  thumb_path text unique,
  created_at timestamptz not null default now(),
  unique (submission_id, kind, position)
);

create table public.comments (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null references public.submissions (id) on delete cascade,
  author_id uuid not null default auth.uid() references public.profiles (id) on delete restrict,
  body text not null check (length(btrim(body)) between 1 and 1000),
  created_at timestamptz not null default now()
);
create index comments_submission on public.comments (submission_id);

-- 6. 권한 도우미 (RLS 안에서 profiles를 다시 읽을 때 재귀를 피하려고 security definer) --
create function public.my_role() returns public.app_role
language sql stable security definer set search_path = ''
as $$ select role from public.profiles where id = auth.uid() and status = 'active' $$;

create function public.is_class_user() returns boolean
language sql stable security definer set search_path = ''
as $$ select public.my_role() is not null $$;

create function public.is_open() returns boolean
language sql stable security definer set search_path = ''
as $$ select public.kst_today() < read_only_from from public.app_settings where id = 1 $$;

-- 빠진 멤버(left)의 기록·코멘트·사진은 화면에서 숨기고 DB에만 둔다
create function public.is_active_user(p_id text) returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.profiles where id::text = p_id and status = 'active') $$;

-- 7. 트리거 ---------------------------------------------------------------
create function public.homework_before_update() returns trigger
language plpgsql set search_path = ''
as $$
begin
  if (new.title, new.description, new.kind, new.date)
     is distinct from (old.title, old.description, old.kind, old.date) then
    new.edited_at := now();
    new.updated_at := now();
  end if;
  return new;
end $$;
create trigger homework_before_update before update on public.homework
  for each row execute function public.homework_before_update();

create function public.submission_before_write() returns trigger
language plpgsql set search_path = ''
as $$
declare
  hw public.homework;
begin
  if tg_op = 'UPDATE' then
    new.user_id := old.user_id;            -- 작성자는 바꿀 수 없다
    new.created_at := old.created_at;
    if (new.homework_id, new.run_date, new.distance_km, new.rpe, new.memo)
       is distinct from (old.homework_id, old.run_date, old.distance_km, old.rpe, old.memo) then
      new.updated_at := now();
    end if;
  end if;

  -- 숙제 연결이나 뛴 날짜가 바뀔 때만 검사한다 (숙제 요일이 나중에 옮겨져도 기존 기록은 그대로 둔다)
  if tg_op = 'INSERT'
     or new.homework_id is distinct from old.homework_id
     or new.run_date is distinct from old.run_date then
    if new.run_date > public.kst_today() then
      raise exception 'future_run_date';
    end if;
    if new.homework_id is null then
      new.counts_as_required := false;
    else
      select * into hw from public.homework where id = new.homework_id;
      if hw.kind = 'rest' then
        raise exception 'rest_not_allowed';
      elsif hw.kind = 'race' and new.run_date <> hw.date then
        raise exception 'race_no_swap';
      elsif abs(public.week_of(new.run_date) - hw.week) > 1 then
        raise exception 'outside_swap_window';
      end if;
      if tg_op = 'INSERT' or new.homework_id is distinct from old.homework_id then
        new.counts_as_required := (hw.kind = 'required');
      end if;
    end if;
  else
    new.counts_as_required := old.counts_as_required;
  end if;
  return new;
end $$;
create trigger submission_before_write before insert or update on public.submissions
  for each row execute function public.submission_before_write();

-- 8. RLS -----------------------------------------------------------------
alter table public.app_settings enable row level security;
alter table public.invites enable row level security;      -- 정책 없음: RPC로만
alter table public.profiles enable row level security;
alter table public.weeks enable row level security;
alter table public.homework enable row level security;
alter table public.submissions enable row level security;
alter table public.submission_photos enable row level security;
alter table public.comments enable row level security;

create policy "class reads settings" on public.app_settings
  for select to authenticated using ((select public.is_class_user()));

create policy "class reads active profiles" on public.profiles
  for select to authenticated using ((select public.is_class_user()) and status = 'active');

create policy "class reads weeks" on public.weeks
  for select to authenticated using ((select public.is_class_user()));
create policy "coach edits week goal" on public.weeks
  for update to authenticated
  using ((select public.my_role()) = 'coach' and (select public.is_open()))
  with check ((select public.my_role()) = 'coach');

create policy "class reads homework" on public.homework
  for select to authenticated using ((select public.is_class_user()));
create policy "coach adds homework" on public.homework
  for insert to authenticated with check ((select public.my_role()) = 'coach' and (select public.is_open()));
create policy "coach edits homework" on public.homework
  for update to authenticated
  using ((select public.my_role()) = 'coach' and (select public.is_open()))
  with check ((select public.my_role()) = 'coach');
create policy "coach deletes homework" on public.homework
  for delete to authenticated using ((select public.my_role()) = 'coach' and (select public.is_open()));

create policy "class reads active members' submissions" on public.submissions
  for select to authenticated
  using ((select public.is_class_user()) and public.is_active_user(user_id::text));
create policy "member adds own submission" on public.submissions
  for insert to authenticated
  with check (user_id = (select auth.uid()) and (select public.my_role()) = 'member' and (select public.is_open()));
create policy "member edits own submission" on public.submissions
  for update to authenticated
  using (user_id = (select auth.uid()) and (select public.my_role()) = 'member' and (select public.is_open()))
  with check (user_id = (select auth.uid()));
create policy "member deletes own submission" on public.submissions
  for delete to authenticated
  using (user_id = (select auth.uid()) and (select public.my_role()) = 'member' and (select public.is_open()));

create policy "class reads photos of visible submissions" on public.submission_photos
  for select to authenticated
  using ((select public.is_class_user()) and exists (select 1 from public.submissions s where s.id = submission_id));
create policy "member adds photos to own submission" on public.submission_photos
  for insert to authenticated
  with check (
    (select public.my_role()) = 'member' and (select public.is_open())
    and (storage.foldername(path))[1] = (select auth.uid())::text
    and exists (select 1 from public.submissions s where s.id = submission_id and s.user_id = (select auth.uid()))
  );
create policy "member removes photos from own submission" on public.submission_photos
  for delete to authenticated
  using (
    (select public.is_open())
    and exists (select 1 from public.submissions s where s.id = submission_id and s.user_id = (select auth.uid()))
  );

create policy "class reads active members' comments" on public.comments
  for select to authenticated
  using (
    (select public.is_class_user()) and public.is_active_user(author_id::text)
    and exists (select 1 from public.submissions s where s.id = submission_id)
  );
create policy "class writes own comment" on public.comments
  for insert to authenticated
  with check (author_id = (select auth.uid()) and (select public.is_class_user()) and (select public.is_open()));
create policy "author deletes own comment" on public.comments
  for delete to authenticated using (author_id = (select auth.uid()) and (select public.is_open()));
-- 코멘트 수정 정책은 두지 않는다 (수정 기능 없음)

-- 9. RPC ------------------------------------------------------------------
-- 초대 첫 화면: 로그인 전에도 부른다.
create function public.get_invite(p_code text)
returns table (class_name text, role public.app_role, closed_reason text)
language sql stable security definer set search_path = ''
as $$
  select s.class_name, i.role,
    case
      when not i.active then 'inactive'
      when not public.is_open() then 'app_closed'
      when i.max_active is not null and (
        select count(*) from public.profiles p where p.role = i.role and p.status = 'active'
      ) >= i.max_active then 'full'
    end
  from public.invites i cross join public.app_settings s
  where i.code = p_code and s.id = 1
$$;

-- 이름 확인 뒤 가입. 이미 가입했으면 지금 역할을 돌려준다.
create function public.join_class(p_code text, p_name text) returns public.app_role
language plpgsql security definer set search_path = ''
as $$
declare
  inv public.invites;
  me public.profiles;
  v_color smallint;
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

  if inv.role = 'member' then
    -- 비어 있는 가장 앞 자리(=색)를 이어받는다
    select min(c)::smallint into v_color from generate_series(1, 6) c
    where not exists (
      select 1 from public.profiles p
      where p.role = 'member' and p.status = 'active' and p.color = c
    );
    -- 빠진 멤버 자리를 이어받으면 들어온 주부터 달성률을 센다
    if exists (
      select 1 from public.profiles p where p.role = 'member' and p.status = 'left' and p.color = v_color
    ) then
      v_start := least(12, greatest(1, public.week_of(public.kst_today())));
    end if;
  end if;

  insert into public.profiles (id, name, role, color, start_week)
  values (auth.uid(), p_name, inv.role, v_color, v_start);
  return inv.role;
end $$;

-- 기록 올리기·수정: 기록과 사진을 한 번에 저장. 사진 파일은 먼저 Storage에 올리고 경로만 넘긴다.
-- p_photos: [{"kind":"record","path":"<uid>/<uuid>.jpg","thumb_path":"<uid>/<uuid>_t.jpg"}, ...] (칸 안 순서대로)
-- 돌려주는 removed_paths는 빠진 사진 경로. 화면에서 Storage에서 지운다.
create function public.save_submission(
  p_id uuid,
  p_homework_id uuid,
  p_run_date date,
  p_distance_km numeric,
  p_rpe smallint,
  p_memo text,
  p_photos jsonb
) returns table (submission_id uuid, removed_paths text[])
language plpgsql security invoker set search_path = ''
as $$
#variable_conflict use_column
declare
  v_id uuid;
  v_old text[];
  v_new text[];
begin
  if p_id is null then
    insert into public.submissions (homework_id, run_date, distance_km, rpe, memo)
    values (p_homework_id, p_run_date, p_distance_km, p_rpe, coalesce(p_memo, ''))
    returning id into v_id;
    v_old := '{}';
  else
    update public.submissions
       set homework_id = p_homework_id, run_date = p_run_date,
           distance_km = p_distance_km, rpe = p_rpe, memo = coalesce(p_memo, '')
     where id = p_id
    returning id into v_id;
    if v_id is null then raise exception 'not_found_or_not_allowed'; end if;
    select coalesce(array_agg(x), '{}') into v_old
      from public.submission_photos sp, unnest(array[sp.path, sp.thumb_path]) x
     where sp.submission_id = v_id and x is not null;
    delete from public.submission_photos where submission_id = v_id;
  end if;

  insert into public.submission_photos (submission_id, kind, position, path, thumb_path)
  select v_id, (e ->> 'kind')::public.photo_kind,
         row_number() over (partition by e ->> 'kind' order by ord),
         e ->> 'path', e ->> 'thumb_path'
    from jsonb_array_elements(coalesce(p_photos, '[]')) with ordinality as t(e, ord);

  if not exists (select 1 from public.submission_photos where submission_id = v_id and kind = 'record') then
    raise exception 'record_photo_required';
  end if;

  select coalesce(array_agg(x), '{}') into v_new
    from public.submission_photos sp, unnest(array[sp.path, sp.thumb_path]) x
   where sp.submission_id = v_id and x is not null;

  return query select v_id, array(select unnest(v_old) except select unnest(v_new));
end $$;

-- 기록 삭제: 사진·코멘트가 함께 지워지고, 지울 사진 경로를 돌려준다.
create function public.delete_submission(p_id uuid) returns text[]
language plpgsql security invoker set search_path = ''
as $$
declare
  v_paths text[];
begin
  select coalesce(array_agg(x), '{}') into v_paths
    from public.submission_photos sp, unnest(array[sp.path, sp.thumb_path]) x
   where sp.submission_id = p_id and x is not null;
  delete from public.submissions where id = p_id;
  if not found then raise exception 'not_found_or_not_allowed'; end if;
  return v_paths;
end $$;

-- 내 기록의 코치 코멘트를 봤다고 표시 (보기 전용 기간에도 동작)
create function public.mark_coach_comments_seen(p_submission_id uuid) returns void
language sql security definer set search_path = ''
as $$
  update public.submissions set coach_comment_seen_at = now()
   where id = p_submission_id and user_id = auth.uid()
$$;

-- 숙제 관리 저장: 한 주의 목적과 7일 숙제를 한 번에 저장. 요일 이동은 같은 id에 날짜만 바꿔 보낸다.
-- p_days: [{"id": "<있으면 기존 숙제>", "date":"2027-01-05","title":"...","description":"...","kind":"required"}, ...]
-- 목록에서 빠진 기존 숙제는 지운다 (기록이 연결된 숙제면 오류).
create function public.save_week(p_week smallint, p_goal text, p_days jsonb) returns void
language plpgsql security invoker set search_path = ''
as $$
declare
  d jsonb;
  v_ids uuid[] := '{}';
  v_id uuid;
begin
  if public.my_role() is distinct from 'coach' then raise exception 'coach_only'; end if;

  update public.weeks set goal = coalesce(p_goal, ''), updated_at = now() where week = p_week;

  for d in select * from jsonb_array_elements(p_days) loop
    if public.week_of((d ->> 'date')::date) <> p_week then
      raise exception 'date_outside_week';
    end if;
    v_id := nullif(d ->> 'id', '')::uuid;
    if v_id is null then
      insert into public.homework (date, title, description, kind)
      values ((d ->> 'date')::date, d ->> 'title', coalesce(d ->> 'description', ''),
              (d ->> 'kind')::public.homework_kind)
      returning id into v_id;
    else
      update public.homework
         set date = (d ->> 'date')::date, title = d ->> 'title',
             description = coalesce(d ->> 'description', ''),
             kind = (d ->> 'kind')::public.homework_kind
       where id = v_id and week = p_week;
      if not found then raise exception 'homework_not_in_week'; end if;
    end if;
    v_ids := v_ids || v_id;
  end loop;

  begin
    delete from public.homework where week = p_week and id <> all (v_ids);
  exception when foreign_key_violation then
    raise exception 'homework_has_records';
  end;
end $$;

-- 10. 실행 권한 -------------------------------------------------------------
revoke all on all tables in schema public from anon;
revoke execute on all functions in schema public from public, anon;
grant execute on function public.get_invite(text) to anon, authenticated;
grant execute on function
  public.join_class(text, text),
  public.save_submission(uuid, uuid, date, numeric, smallint, text, jsonb),
  public.delete_submission(uuid),
  public.mark_coach_comments_seen(uuid),
  public.save_week(smallint, text, jsonb),
  public.my_role(), public.is_class_user(), public.is_open(), public.is_active_user(text),
  public.kst_today(), public.week_of(date)
  to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;

-- 11. Storage --------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', false, 3145728, array['image/jpeg', 'image/png', 'image/webp']);

create policy "class views photos" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'photos' and (select public.is_class_user())
    and public.is_active_user((storage.foldername(name))[1])
  );
create policy "member uploads to own folder" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and (select public.my_role()) = 'member' and (select public.is_open())
  );
create policy "member deletes own files" on storage.objects
  for delete to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
