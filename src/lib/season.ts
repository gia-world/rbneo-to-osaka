import { addDays } from "./dates.ts";
import { dateOf, TOTAL_WEEKS } from "./weeks.ts";

/** 대회 날 (12주차 일요일). 기록과 코멘트는 되지만 달성률에는 넣지 않고 다른 날로 대체할 수 없다. */
export const RACE_DATE = dateOf(TOTAL_WEEKS, 6);

/**
 * 이날부터 보기만 된다 (기록, 코멘트, 숙제 관리를 닫는다). 이 값 하나로 보기 전용을 켜고 끈다.
 * 일정이 바뀌면 이 날짜만 고치고, 보기 전용을 쓰지 않으려면 null로 둔다.
 */
export const READ_ONLY_FROM: string | null = addDays(RACE_DATE, 1);

/** 이날부터 앱을 닫는다 (3월 말까지 보기만 하고 4월 1일부터 닫힘). */
export const CLOSED_FROM = "2027-04-01";

export type SeasonMode = "open" | "readOnly" | "closed";

export function seasonMode(today: string): SeasonMode {
  if (today >= CLOSED_FROM) return "closed";
  if (READ_ONLY_FROM !== null && today >= READ_ONLY_FROM) return "readOnly";
  return "open";
}
