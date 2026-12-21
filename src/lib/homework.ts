import { dayIndex, dayName, mondayOf } from "./dates.ts";
import type { Comment, Homework, Submission, User } from "./types.ts";
import { ACHIEVEMENT_START_WEEK, COMMENT_WAIT_START_WEEK, weekOf } from "./weeks.ts";

/**
 * 한 사람에게 숙제 하나가 어떤 상태인지 (위클리는 숙제 기준).
 * - done: 그 요일에 했다
 * - swapped: 다른 날에 했다 (대체)
 * - missed: 필수 숙제인데 날짜가 지났고 아직 올리지 않았다
 * - pending: 아직 올리지 않았고 놓친 것도 아니다
 */
export type HomeworkState = "done" | "swapped" | "missed" | "pending";

/** 토요일은 숙제가 아니라 정기 훈련이지만 계산은 필수 숙제와 똑같이 한다. */
export function isSaturdayTraining(homework: Homework): boolean {
  return dayIndex(homework.date) === 5;
}

export function findSubmission(
  submissions: readonly Submission[],
  userId: string,
  homeworkId: string,
): Submission | undefined {
  return submissions.find((s) => s.userId === userId && s.homeworkId === homeworkId);
}

export function homeworkState(
  homework: Homework,
  userId: string,
  submissions: readonly Submission[],
  today: string,
): { state: HomeworkState; submission?: Submission } {
  const submission =
    homework.id === FIRST_TRAINING_ID
      ? submissions.find((s) => s.userId === userId && isFirstTraining(s))
      : findSubmission(submissions, userId, homework.id);
  if (submission) {
    return { state: submission.runDate === homework.date ? "done" : "swapped", submission };
  }
  const isMissed = homework.kind === "required" && homework.date < today;
  return { state: isMissed ? "missed" : "pending" };
}

export function isCompleted(state: HomeworkState): boolean {
  return state === "done" || state === "swapped";
}

export type Achievement = { done: number; due: number };

/**
 * 완료한 필수 숙제 ÷ 오늘까지의 필수 숙제. 오늘 숙제는 아직 안 했어도 넣는다.
 * 선택·휴식 숙제와 대회는 빼고, 미리 한 숙제는 그 숙제 날짜가 됐을 때부터 넣는다.
 * 부상·컨디션으로 쉰 숙제도 따로 두지 않고 안 올린 숙제와 똑같이 센다.
 * startWeek 전 주차의 숙제는 넣지 않는다 (기본은 ACHIEVEMENT_START_WEEK).
 * 필수였다가 선택·휴식으로 바뀐 숙제는 이미 인증한 사람만 완료로 계속 세고, 안 한 사람은 뺀다
 * (기록의 countsAsRequired: 연결할 때 필수였던 숙제).
 * 중간에 들어온 멤버는 들어온 주차(user.startWeek)부터 센다. id만 넘기면 처음부터 함께한 멤버로 본다.
 */
export function achievement(
  user: string | Pick<User, "id" | "startWeek">,
  homework: readonly Homework[],
  submissions: readonly Submission[],
  today: string,
  startWeek = ACHIEVEMENT_START_WEEK,
): Achievement {
  const userId = typeof user === "string" ? user : user.id;
  const from = Math.max(startWeek, typeof user === "string" ? 1 : user.startWeek);
  let done = 0;
  let due = 0;
  for (const hw of homework) {
    if (hw.date > today || hw.week < from) continue;
    const { state, submission } = homeworkState(hw, userId, submissions, today);
    if (hw.kind !== "required" && !submission?.countsAsRequired) continue;
    due++;
    if (isCompleted(state)) done++;
  }
  return { done, due };
}

/** 멤버 6명의 완료 합계 ÷ 필수 숙제 합계. 코치와 스탭은 넣지 않는다. */
export function teamAchievement(
  users: readonly User[],
  homework: readonly Homework[],
  submissions: readonly Submission[],
  today: string,
  startWeek = ACHIEVEMENT_START_WEEK,
): Achievement {
  return members(users).reduce<Achievement>(
    (sum, user) => {
      const one = achievement(user, homework, submissions, today, startWeek);
      return { done: sum.done + one.done, due: sum.due + one.due };
    },
    { done: 0, due: 0 },
  );
}

/** 계산할 숙제가 아직 없으면 null. */
export function percent({ done, due }: Achievement): number | null {
  return due === 0 ? null : Math.round((done / due) * 100);
}

export function members(users: readonly User[]): User[] {
  return users.filter((u) => u.role === "member").sort((a, b) => a.order - b.order);
}

/** 코치 코멘트가 없는 숙제 기록. 멤버나 스탭 코멘트만 있어도 대기이고, 개인 러닝은 뺀다. */
/**
 * 12월 6일은 첫 훈련 날이라 지혜님 기록 하나를 예외로 둔다 (숙제 관리에는 없다).
 * 그날의 개인 러닝은 "첫 훈련"으로 보이고, 개인 러닝 횟수에 넣지 않으며, 날짜를 바꿀 수 없다.
 * 위클리(1주차는 12월 7일부터)에는 나오지 않지만, 달성률에는 필수 숙제 1개로 센다 (withFirstTraining).
 */
export const FIRST_TRAINING_DATE = "2026-12-06";
export const FIRST_TRAINING_ID = "first-training";

/** 달성률에만 쓰는 12월 6일 첫 훈련 숙제. 1주차부터 함께한 멤버에게 센다. */
const FIRST_TRAINING_HOMEWORK: Homework = {
  id: FIRST_TRAINING_ID,
  week: 1,
  date: FIRST_TRAINING_DATE,
  title: "첫 훈련",
  description: "",
  kind: "required",
  edited: false,
};

/** 달성률을 셀 숙제 목록에 첫 훈련을 더한다 (전체 누적, 12월 먼슬리). 주간 숫자에는 쓰지 않는다. */
export function withFirstTraining(homework: readonly Homework[]): Homework[] {
  return [FIRST_TRAINING_HOMEWORK, ...homework];
}

export function isFirstTraining(s: Pick<Submission, "homeworkId" | "runDate">): boolean {
  return s.homeworkId === null && s.runDate === FIRST_TRAINING_DATE;
}

/** 개인 러닝의 이름: 보통 "개인 러닝", 첫 훈련 날 기록은 "첫 훈련". */
export function personalTitle(s: Pick<Submission, "homeworkId" | "runDate">): string {
  return isFirstTraining(s) ? "첫 훈련" : "개인 러닝";
}

export function isAwaitingCoach(
  submission: Submission,
  comments: readonly Comment[],
  users: readonly User[],
  homework: readonly Pick<Homework, "id" | "week">[],
): boolean {
  if (submission.homeworkId === null) return false;
  // 숙제 주차로 판단한다: 1~2주차 숙제는 3주차 뒤에 대체해 올려도 대기가 아니다.
  const week =
    homework.find((h) => h.id === submission.homeworkId)?.week ?? weekOf(submission.runDate);
  if (week < COMMENT_WAIT_START_WEEK) return false;
  const coachIds = new Set(users.filter((u) => u.role === "coach").map((u) => u.id));
  return !comments.some((c) => c.submissionId === submission.id && coachIds.has(c.authorId));
}

/** 달력과 선택 숙제 목록에 쓰는 짧은 이름: "1,600m × 6~7" → "인터벌", "휴식 또는 8km" → "8km". */
export function shortTitle(title: string): string {
  if (/\d\s*[×x]\s*\d|m\s*[×x]/.test(title)) return "인터벌";
  return title.match(/[\d.]+km/)?.[0] ?? title.slice(0, 3);
}

/** 대체한 날: "수요일에 완료", 다른 주면 "지난주 일요일에 완료", "다음 주 월요일에 완료". */
export function completedOnLabel(homework: Homework, runDate: string): string {
  const diff = mondayOf(runDate).localeCompare(mondayOf(homework.date));
  const prefix = diff > 0 ? "다음 주 " : diff < 0 ? "지난주 " : "";
  return `${prefix}${dayName(runDate)}요일에 완료`;
}

/** 기록 설명 뒤에 거리를 붙인다: "숙제 · 8km", "개인 러닝 · 5km". 거리가 없으면 그대로. */
export function withDistance(label: string, distanceKm: number | null): string {
  if (distanceKm === null) return label;
  return label ? `${label} · ${distanceKm}km` : `${distanceKm}km`;
}
