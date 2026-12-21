-- 숙제는 미리 내주는 것이라, 그 주가 시작된 뒤(그 주 월요일 0시, 한국 시간)에는 요일을 옮길 수 없다.
-- 내용과 종류는 주가 시작돼도 고칠 수 있다. 본문은 이 검사만 더하고 그대로.
create or replace function public.save_week(p_week smallint, p_goal text, p_days jsonb) returns void
language plpgsql security invoker set search_path = ''
as $$
declare
  d jsonb;
  v_ids uuid[] := '{}';
  v_id uuid;
  v_started boolean;
begin
  if public.my_role() is distinct from 'coach' then raise exception 'coach_only'; end if;

  select public.kst_today() >= starts_on into v_started from public.weeks where week = p_week;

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
      if v_started and exists (
        select 1 from public.homework h where h.id = v_id and h.date <> (d ->> 'date')::date
      ) then
        raise exception 'week_started';
      end if;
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
