-- get_advisors 확인 뒤 보완
-- 1. 외래 키 인덱스 (성능 권고)
create index comments_author on public.comments (author_id);
create index homework_week on public.homework (week);

-- 2. is_active_user는 RPC로도 불릴 수 있어서, 클래스 밖 사람에게는 늘 false를 돌려준다
create or replace function public.is_active_user(p_id text) returns boolean
language sql stable security definer set search_path = ''
as $$
  select public.my_role() is not null
     and exists (select 1 from public.profiles where id::text = p_id and status = 'active')
$$;
