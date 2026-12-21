-- RPE를 1~10, 0.5 단위로 저장한다 (슬라이더). 기존 정수 값은 그대로 7 → 7.0이 된다.
alter table public.submissions
  alter column rpe type numeric(3, 1) using rpe::numeric(3, 1);

alter table public.submissions drop constraint submissions_rpe_check;
alter table public.submissions
  add constraint submissions_rpe_check check (rpe between 1 and 10 and rpe * 2 = trunc(rpe * 2));

-- 인자 타입이 바뀌므로 다시 만든다. 본문은 그대로.
drop function public.save_submission(uuid, uuid, date, numeric, smallint, text, jsonb);

create function public.save_submission(
  p_id uuid,
  p_homework_id uuid,
  p_run_date date,
  p_distance_km numeric,
  p_rpe numeric,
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

revoke all on function public.save_submission(uuid, uuid, date, numeric, numeric, text, jsonb) from public, anon;
grant execute on function public.save_submission(uuid, uuid, date, numeric, numeric, text, jsonb) to authenticated;
