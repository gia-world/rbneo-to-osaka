-- 달성률을 처음부터 센다: 12월 6일 첫 훈련과 1주차부터 (앱에서 첫 훈련을 필수 숙제 1개로 더한다).
alter table public.app_settings alter column achievement_start_week set default 1;
update public.app_settings set achievement_start_week = 1, updated_at = now();
