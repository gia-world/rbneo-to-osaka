-- 12월 6일 첫 훈련: 숙제에 연결하지 않고(숙제 연결 없는 12월 6일 기록 = 첫 훈련), 멤버마다 한 번만 올린다.
alter table public.submissions
  add constraint submissions_first_training_no_homework
  check (run_date <> date '2026-12-06' or homework_id is null);
create unique index submissions_one_first_training
  on public.submissions (user_id) where run_date = date '2026-12-06';
