-- 답글 알림(코치): 코치가 기록을 마지막으로 연 시각. 그보다 늦게 달린 기록 주인의 답글을 안 읽음으로 센다.
alter table public.submissions add column coach_seen_at timestamptz;

-- 코치가 숙제 상세나 먼슬리 날짜를 열면 그 기록들을 읽음으로 표시한다. 보기 전용 기간에도 동작.
create function public.mark_seen_by_coach(p_submission_ids uuid[]) returns void
language sql security definer set search_path = ''
as $$
  update public.submissions set coach_seen_at = now()
   where id = any (p_submission_ids) and public.my_role() = 'coach'
$$;
revoke execute on function public.mark_seen_by_coach(uuid[]) from public, anon;
grant execute on function public.mark_seen_by_coach(uuid[]) to authenticated;
