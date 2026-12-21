-- 1~12주차 훈련 목적과 지금 등록된 숙제 (멤버·기록 데이터는 넣지 않는다)
-- 다시 돌려도 괜찮다: 목적은 덮어쓰고, 숙제는 그 날짜에 없을 때만 넣는다.
begin;
update public.weeks set goal = '포인트 훈련: 역치 부근의 누적 노출 시간을 확보하고, 일정한 강도를 유지하는 능력을 길러요.

롱런: 남산의 경사 변화에 적응하며 장시간 유산소 운동과 안정적인 리듬을 연습해요.', updated_at = now() where week = 1;
update public.weeks set goal = '포인트 훈련: 짧은 반복으로 속도 감각을 깨우고 회복을 지켜요.

롱런: 거리를 조금 줄이고 일정한 리듬을 유지해요.', updated_at = now() where week = 2;
update public.weeks set goal = '포인트 훈련: 긴 반복으로 역치 페이스를 오래 유지해요.

롱런: 남산 4회전으로 다시 늘려요.', updated_at = now() where week = 3;
update public.weeks set goal = '대회 주간: 몸을 가볍게 유지하고 충분히 쉬어요.', updated_at = now() where week = 12;
insert into public.homework (date, title, description, kind)
select v.date::date, v.title, v.description, v.kind::public.homework_kind
from (values
  ('2026-12-07', '휴식', '', 'rest'),
  ('2026-12-08', '1,600m × 6~7', 'A조 5:30/km · B조 5:45/km · 회복 90~120초
A조 400m 132초 · 1,600m 8분 48초
B조 400m 138초 · 1,600m 9분 12초', 'required'),
  ('2026-12-09', '휴식 또는 8km', '7:00/km', 'optional'),
  ('2026-12-10', 'Zone 2 15km', '135~145bpm', 'required'),
  ('2026-12-11', '조깅 5km', '6:10/km', 'required'),
  ('2026-12-12', '남산 4회전 27.2km', '토요 훈련 · 저강도 중심', 'required'),
  ('2026-12-13', '휴식', '', 'rest'),
  ('2026-12-14', '휴식', '', 'rest'),
  ('2026-12-15', '1,000m × 8', 'A조 4:20/km · B조 4:35/km · 회복 90초', 'required'),
  ('2026-12-16', '휴식 또는 8km', '7:00/km', 'optional'),
  ('2026-12-17', 'Zone 2 12km', '135~145bpm', 'required'),
  ('2026-12-18', '조깅 5km', '6:10/km', 'required'),
  ('2026-12-19', '남산 3회전 20.4km', '토요 훈련 · 저강도 중심', 'required'),
  ('2026-12-20', '휴식', '', 'rest'),
  ('2026-12-21', '휴식', '', 'rest'),
  ('2026-12-22', '2,000m × 4', 'A조 4:45/km · B조 5:00/km · 회복 2분', 'required'),
  ('2026-12-23', '휴식 또는 8km', '7:00/km', 'optional'),
  ('2026-12-24', 'Zone 2 15km', '135~145bpm', 'required'),
  ('2026-12-25', '조깅 6km', '6:10/km', 'required'),
  ('2026-12-26', '남산 4회전 27.2km', '토요 훈련 · 저강도 중심', 'required'),
  ('2026-12-27', '휴식', '', 'rest'),
  ('2027-02-22', '휴식', '', 'rest'),
  ('2027-02-23', '조깅 6km + 질주 4회', '6:10/km · 질주 100m', 'required'),
  ('2027-02-24', '휴식', '', 'rest'),
  ('2027-02-25', '조깅 5km', '6:20/km', 'required'),
  ('2027-02-26', '휴식', '', 'rest'),
  ('2027-02-27', '조깅 3km', '토요 훈련 · 아주 가볍게', 'required'),
  ('2027-02-28', '오사카 마라톤', '42.195km · 오사카', 'race')) as v(date, title, description, kind)
where not exists (select 1 from public.homework h where h.date = v.date::date);
commit;
