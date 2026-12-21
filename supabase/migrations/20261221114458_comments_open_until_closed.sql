-- 보기 전용 기간(read_only_from ~ 3월 말)에도 코멘트는 쓰고 지울 수 있다. 4월 1일 앱이 닫히면 막는다.
-- 기록 올리기·수정, 숙제 관리 정책은 그대로 is_open()을 쓴다.
create function public.is_not_closed() returns boolean
language sql stable set search_path = ''
as $$ select public.kst_today() < date '2027-04-01' $$;
revoke execute on function public.is_not_closed() from public, anon;
grant execute on function public.is_not_closed() to authenticated;

drop policy "class writes own comment" on public.comments;
create policy "class writes own comment" on public.comments
  for insert to authenticated
  with check (author_id = (select auth.uid()) and (select public.is_class_user()) and (select public.is_not_closed()));

drop policy "author deletes own comment" on public.comments;
create policy "author deletes own comment" on public.comments
  for delete to authenticated
  using (author_id = (select auth.uid()) and (select public.is_not_closed()));
