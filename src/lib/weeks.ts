export const TOTAL_WEEKS = 12;

/**
 * 달성률을 세기 시작하는 주차. 처음(12월 6일 첫 훈련과 1주차)부터 센다.
 * DB의 app_settings.achievement_start_week가 있으면 그 값을 따른다.
 */
export const ACHIEVEMENT_START_WEEK = 1;
/**
 * 코치 코멘트 대기로 세기 시작하는 주차. 2주차까지 기록은 앱이 생기기 전이라
 * 대기 수(전체, 주차별)와 카드의 "코멘트 대기" 표시에서 뺀다.
 */
export const COMMENT_WAIT_START_WEEK = 3;
const FIRST_MONDAY = Date.UTC(2026, 11, 7);
const DAY = 86_400_000;

export const DAY_NAMES = ["월", "화", "수", "목", "금", "토", "일"] as const;

function utcDate(week: number, day: number): Date {
  return new Date(FIRST_MONDAY + ((week - 1) * 7 + day) * DAY);
}

/** 주차와 요일(월=0)로 YYYY-MM-DD를 구한다. */
export function dateOf(week: number, day: number): string {
  return utcDate(week, day).toISOString().slice(0, 10);
}

/** YYYY-MM-DD가 몇 주차인지. 훈련 기간 밖이면 가장 가까운 주차. */
export function weekOf(date: string): number {
  const week = Math.floor((Date.parse(date) - FIRST_MONDAY) / (7 * DAY)) + 1;
  return clampWeek(week);
}

export function clampWeek(week: number): number {
  return Math.min(TOTAL_WEEKS, Math.max(1, week));
}

export function weekName(week: number): string {
  return `WEEK ${String(week).padStart(2, "0")}`;
}

/** "12월 28일 – 1월 3일". 같은 달이면 뒤쪽 월을 생략한다. */
export function weekRange(week: number): string {
  const start = utcDate(week, 0);
  const end = utcDate(week, 6);
  const month = (d: Date) => `${d.getUTCMonth() + 1}월 `;
  const endMonth = start.getUTCMonth() === end.getUTCMonth() ? "" : month(end);
  return `${month(start)}${start.getUTCDate()}일 – ${endMonth}${end.getUTCDate()}일`;
}

export function weekStartShort(week: number): string {
  const start = utcDate(week, 0);
  return `${start.getUTCMonth() + 1}/${start.getUTCDate()}~`;
}
