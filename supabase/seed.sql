-- 1~12주차 훈련 목적과 등록된 숙제 (2026-12-21 DB 내용). 멤버·기록 데이터는 넣지 않는다.
-- 빈 프로젝트를 다시 만들 때만 쓴다: 목적은 비어 있을 때만 채우고, 숙제는 그 날짜에 없을 때만 넣는다.
begin;
update public.weeks set goal = 'POINT TRAINING · 역치 부근 누적 노출
반복 주행과 짧은 회복으로 역치 부근의 누적 노출 시간을 확보하고, 일정한 강도를 유지하는 능력을 기릅니다.

LONG RUN · 지형 적응 및 장시간 유산소 대사
남산의 경사 변화에 적응하며 장시간 유산소 운동을 수행합니다. 또한 지형에 맞춰 강도를 조절하고 안정적인 주행 리듬을 연습합니다.', updated_at = now() where week = 1 and goal = '';
update public.weeks set goal = 'POINT TRAINING · 연속 노출 시간 확대
같은 설정 페이스에서 반복당 주행 시간을 늘려 역치 부근의 연속 노출 시간을 확대하고, 지속적인 페이스 유지 능력을 기릅니다.

LONG RUN · 피로 저항성 및 보급 전략
장시간 유산소 운동과 누적 피로 속에서 주행 리듬을 유지하는 연습을 합니다. 또한 마라톤 실전에 사용할 탄수화물 보급과 수분 섭취 전략을 점검합니다.', updated_at = now() where week = 2 and goal = '';
update public.weeks set goal = 'POINT TRAINING
반복당 지속 거리와 속도를 높여 역치 부근의 연속적인 노출 시간을 확보하고 유산소 지속 능력을 강화합니다.

LSD
장시간 저강도 러닝을 통해 유산소 에너지 대사 시간을 확보하고, 지방을 에너지원으로 활용하는 능력을 향상합니다. 또한 반복적인 지면 충격에 대한 근골격계 적응과 하체 근지구력을 강화하며, 누적 피로 상황에서도 안정적인 주행 자세와 리듬을 유지하는 능력을 기릅니다. 마라톤 실전에 필요한 탄수화물 보급 및 수분 섭취 전략을 점검합니다.', updated_at = now() where week = 3 and goal = '';
update public.weeks set goal = 'POINT TRAINING
동일한 본운동 거리에서 속도를 높여 역치 방향의 자극을 강화하고 빠른 페이스에서의 주행 효율을 향상합니다.

LONG RUN
장시간 유산소 에너지 대사 시간을 확보하고 후반부 페이스 상승을 통해 목표 마라톤 페이스에 대한 적응을 강화합니다.', updated_at = now() where week = 4 and goal = '';
update public.weeks set goal = '대회 주간: 몸을 가볍게 유지하고 충분히 쉬어요.', updated_at = now() where week = 12 and goal = '';
insert into public.homework (date, title, description, kind)
select v.date::date, v.title, v.description, v.kind::public.homework_kind
from (values
  ('2026-12-07', '휴식', '', 'rest'),
  ('2026-12-08', '1,600m × 6~7', 'R 90~120초
A조 5:30/km · 400m 132초 · 1,600m 8분 48초
B조 5:45/km · 400m 138초 · 1,600m 9분 12초
반복 사이 회복 90~120초', 'required'),
  ('2026-12-09', '휴식 또는 8km', '7:00/km', 'optional'),
  ('2026-12-10', 'Zone 2 15km', '135~145bpm', 'required'),
  ('2026-12-11', '조깅 5km', '6:10/km', 'required'),
  ('2026-12-12', '남산 4회전 27.2km', '토요 훈련 · 저강도 중심', 'required'),
  ('2026-12-13', '휴식', '', 'rest'),
  ('2026-12-14', 'Zone 2 10km', '135~145bpm', 'required'),
  ('2026-12-15', '3,000m × 3', 'R 3분
A조 5:30/km · 400m 132초 · 3,000m 16분 30초
B조 5:45/km · 400m 138초 · 3,000m 17분 15초
반복 사이 회복 3분', 'required'),
  ('2026-12-16', '휴식 또는 8km', '7:00/km', 'optional'),
  ('2026-12-17', 'Zone 2 15km', '135~145bpm', 'required'),
  ('2026-12-18', '조깅 5km', '6:10/km', 'required'),
  ('2026-12-19', '올림픽공원 35km', '토요 훈련', 'required'),
  ('2026-12-20', '휴식', '', 'rest'),
  ('2026-12-21', '휴식', '', 'rest'),
  ('2026-12-22', '5,000m × 2', 'R 3분
A조 5:10/km · 400m 124초 · 5,000m 25분 50초
B조 5:25/km · 400m 130초 · 5,000m 27분 05초
반복 사이 회복 3분', 'required'),
  ('2026-12-23', '휴식 또는 8km', '6:50/km', 'optional'),
  ('2026-12-24', 'Zone 2 15km', '135~145bpm', 'required'),
  ('2026-12-25', '휴식 또는 조깅 5km', '6:10/km', 'optional'),
  ('2026-12-26', '30km LSD', '토요 훈련 · 20km 140~145bpm · 10km 145~155bpm', 'required'),
  ('2026-12-27', '휴식', '', 'rest'),
  ('2026-12-28', 'Zone 2 8km', '135~145bpm', 'required'),
  ('2026-12-29', '2,000m × 5', 'R 90초
A조 5:00/km · 400m 120초 · 2,000m 10분
B조 5:15/km · 400m 126초 · 2,000m 10분 30초
반복 사이 회복 90초', 'required'),
  ('2026-12-30', '휴식 또는 8km', '7:00/km', 'optional'),
  ('2026-12-31', 'Zone 2 16km', '135~145bpm', 'required'),
  ('2027-01-01', '조깅 4km', '6:10/km', 'required'),
  ('2027-01-02', '25km Long Run', '토요 훈련 · 15km 6:30 · 5km 6:20 · 5km 6:10', 'required'),
  ('2027-01-03', '휴식', '', 'rest'),
  ('2027-02-22', '휴식', '', 'rest'),
  ('2027-02-23', '조깅 6km + 질주 4회', '6:10/km · 질주 100m', 'required'),
  ('2027-02-24', '휴식', '', 'rest'),
  ('2027-02-25', '조깅 5km', '6:20/km', 'required'),
  ('2027-02-26', '휴식', '', 'rest'),
  ('2027-02-27', '조깅 3km', '토요 훈련 · 아주 가볍게', 'required'),
  ('2027-02-28', '오사카 마라톤', '42.195km · 오사카', 'race')) as v(date, title, description, kind)
where not exists (select 1 from public.homework h where h.date = v.date::date);
commit;
