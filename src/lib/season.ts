import { addDays } from "./dates.ts";
import type { Role } from "./types.ts";
import { dateOf, TOTAL_WEEKS } from "./weeks.ts";

/** 대회 날 (12주차 일요일). 기록과 코멘트는 되지만 달성률에는 넣지 않고 다른 날로 대체할 수 없다. */
export const RACE_DATE = dateOf(TOTAL_WEEKS, 6);

/**
 * 이날부터 보기만 된다: 기록 올리기·수정과 숙제 관리를 닫고, 코멘트는 계속 남길 수 있다.
 * 대회 기록을 늦게 올릴 수 있게 3월 3일까지는 열어 둔다.
 * 실제 값은 DB의 app_settings.read_only_from이고, 이 상수는 예시 데이터와 테스트의 기본값이다.
 */
export const READ_ONLY_FROM: string | null = addDays(RACE_DATE, 4);

/** 이날부터 앱을 닫는다 (3월 말까지 보기만 하고 4월 1일부터 닫힘). */
export const CLOSED_FROM = "2027-04-01";

export type SeasonMode = "open" | "readOnly" | "closed";

/** readOnlyFrom은 DB의 app_settings.read_only_from. 없으면 READ_ONLY_FROM. */
export function seasonMode(
  today: string,
  readOnlyFrom: string | null = READ_ONLY_FROM,
): SeasonMode {
  if (today >= CLOSED_FROM) return "closed";
  if (readOnlyFrom !== null && today >= readOnlyFrom) return "readOnly";
  return "open";
}

/** 4월 1일부터 어느 주소로 들어와도 이 화면 하나만 보여준다 (기록은 보이지 않는다). */
export const CLOSED_SCREEN = {
  title: "훈련 인증 보드는 3월 31일에 닫혔어요",
  body: "오사카까지 함께해 주셔서 고마워요.",
} as const;

/** 보기 전용 기간 위클리 안내 아래 줄. 코치에게는 사진 저장을 한 번 더 알린다. */
export function closingNote(role: Role): string {
  return role === "coach"
    ? "4월 1일에 앱이 닫혀요. 필요한 사진은 그 전에 저장해 주세요."
    : "4월 1일에 앱이 닫혀요.";
}

/** 보기 전용 기간의 안내 (위클리 위, 기록 상세 위). */
export const READ_ONLY_NOTICE = {
  week: "훈련이 종료됐어요. 기록은 볼 수만 있고, 코멘트는 3월까지 남길 수 있어요.",
  detail: "훈련이 종료돼서 기록은 볼 수만 있어요. 코멘트는 3월까지 남길 수 있어요.",
} as const;
