-- 12/6 첫 훈련 기록을 받으려고 뛴 날짜 하한을 하루 앞당긴다. 숙제(homework) 날짜 규칙은 그대로 12/7부터.
alter table public.submissions drop constraint submissions_run_date_check;
alter table public.submissions add constraint submissions_run_date_check check (run_date >= date '2026-12-06');
