import { dayName, dayOfMonth } from "./dates.ts";
import { newCoachComments } from "./mine.ts";
import { ACHIEVEMENT_START_WEEK, dateOf } from "./weeks.ts";
import {
  completedOnLabel,
  homeworkState,
  isAwaitingCoach,
  isCompleted,
  members,
  percent,
  teamAchievement,
  type HomeworkState,
} from "./homework.ts";
import type {
  Comment,
  DotStatus,
  Homework,
  HomeworkKind,
  MemberColor,
  Submission,
  User,
} from "./types.ts";

export type WeeklyData = {
  viewer: User;
  users: readonly User[];
  /** 모든 주차의 숙제 */
  homework: readonly Homework[];
  /** 지금 보는 주차 */
  week: number;
  submissions: readonly Submission[];
  comments: readonly Comment[];
  today: string;
  /** 열어 본 코치 코멘트 id. 없으면 새 코멘트 점을 두지 않는다. */
  seen?: ReadonlySet<string>;
  /** 달성률을 세기 시작하는 주 (DB의 app_settings). 없으면 ACHIEVEMENT_START_WEEK. */
  startWeek?: number;
};

export type MemberDot = { userId: string; name: string; color: MemberColor; status: DotStatus };

export type DayCardView = {
  homeworkId: string;
  date: string;
  dayName: string;
  dayNumber: number;
  title: string;
  /** 설명 첫 줄과 "수정됨" */
  sub: string;
  /** 대회 날에만 배지를 붙인다. */
  badge: HomeworkKind | null;
  tone: "plain" | "today" | "rest";
  status: string;
  statusTone: "accent" | "ink";
  /** 휴식 숙제에는 현황표를 두지 않는다. */
  dots: MemberDot[] | null;
  /** 멤버에게만: 내 기록에 새 코치 코멘트가 있다. */
  isNew: boolean;
};

function weekHomework(data: WeeklyData): Homework[] {
  return data.homework
    .filter((h) => h.week === data.week)
    .sort((a, b) => a.date.localeCompare(b.date));
}

function awaiting(data: WeeklyData): Submission[] {
  return data.submissions.filter((s) =>
    isAwaitingCoach(s, data.comments, data.users, data.homework),
  );
}

/** 위클리 카드에 붙는 상태 글자. 멤버는 내 상태, 코치는 코멘트 대기, 스탭은 완료 인원. */
function cardStatus(hw: Homework, data: WeeklyData): Pick<DayCardView, "status" | "statusTone"> {
  const { viewer, users, submissions, today } = data;

  if (viewer.role === "coach") {
    const waiting = awaiting(data).filter((s) => s.homeworkId === hw.id).length;
    return { status: waiting ? `코멘트 대기 ${waiting}` : "", statusTone: "accent" };
  }

  if (viewer.role === "staff") {
    if (hw.kind === "rest") return { status: "", statusTone: "ink" };
    const done = members(users).filter((m) =>
      isCompleted(homeworkState(hw, m.id, submissions, today).state),
    ).length;
    return { status: `${done}명 완료`, statusTone: "ink" };
  }

  const { state, submission } = homeworkState(hw, viewer.id, submissions, today);
  switch (state) {
    case "done":
      return { status: "완료", statusTone: "ink" };
    case "swapped":
      return { status: completedOnLabel(hw, submission!.runDate), statusTone: "ink" };
    case "missed":
      return { status: "아직 안 올림", statusTone: "ink" };
    case "pending": {
      // 대회 카드는 올렸을 때 "완료"만 보여준다.
      const status = hw.date === today && hw.kind !== "race" ? "오늘" : "";
      return { status, statusTone: "accent" };
    }
  }
}

function dotStatus(state: HomeworkState): DotStatus {
  if (state === "done") return "done";
  if (state === "swapped") return "swapped";
  return "empty";
}

export function weeklyCards(data: WeeklyData): DayCardView[] {
  const { viewer, users, submissions, comments, today, seen } = data;
  const fresh = seen ? newCoachComments(viewer, submissions, comments, users, seen) : new Set();
  const isNew = (hw: Homework) =>
    submissions.some((s) => s.homeworkId === hw.id && s.userId === viewer.id && fresh.has(s.id));
  return weekHomework(data).map((hw) => ({
    homeworkId: hw.id,
    date: hw.date,
    dayName: dayName(hw.date),
    dayNumber: dayOfMonth(hw.date),
    title: hw.title,
    sub:
      hw.kind === "race"
        ? "달성률에 넣지 않아요"
        : [hw.description.split("\n")[0], hw.edited ? "수정됨" : ""].filter(Boolean).join(" · "),
    // "선택"은 누르는 것처럼 보이지 않게 훈련명 옆 회색 뱃지로 둔다.
    badge: hw.kind === "race" || hw.kind === "optional" ? hw.kind : null,
    tone: hw.date === today ? "today" : hw.kind === "rest" ? "rest" : "plain",
    ...cardStatus(hw, data),
    dots:
      hw.kind === "rest"
        ? null
        : members(users).map((m) => ({
            userId: m.id,
            name: m.name,
            color: m.color!,
            // 위클리에서는 놓친 숙제도 아직 안 한 숙제처럼 빈자리로 둔다.
            status: dotStatus(homeworkState(hw, m.id, submissions, today).state),
          })),
    isNew: isNew(hw),
  }));
}

/** 위클리 맨 위 멤버 색 안내. 현황표 동그라미와 같은 순서. */
export function memberLegend(
  users: readonly User[],
): { id: string; name: string; color: MemberColor }[] {
  return members(users).map((m) => ({ id: m.id, name: m.name, color: m.color! }));
}

/** 헤더 오른쪽 숫자. 멤버: "내 숙제" (그 주 필수 숙제 중 완료), 코치: 모든 주차의 코멘트 대기, 스탭: 그 주 팀 달성률. */
export function weeklySummary(data: WeeklyData): { value: string; label: string } {
  const { viewer, users, submissions, today } = data;

  if (viewer.role === "coach") {
    return { value: String(awaiting(data).length), label: "코멘트 대기 (전체)" };
  }

  const homework = weekHomework(data);

  if (viewer.role === "staff") {
    const rate = percent(teamAchievement(users, homework, submissions, today, data.startWeek));
    return { value: rate === null ? "–" : `${rate}%`, label: "팀 달성률" };
  }

  const required = homework.filter((h) => h.kind === "required");
  if (!required.length) return { value: "–", label: "내 숙제" };
  const done = required.filter((h) =>
    isCompleted(homeworkState(h, viewer.id, submissions, today).state),
  ).length;
  return { value: `${done}/${required.length}`, label: "내 숙제" };
}

/** 코치에게: 지금 보는 주차가 아닌 주의 코멘트 대기 수. */
export function otherWeeksAwaiting(data: WeeklyData): { week: number; count: number }[] {
  const weekOfHomework = new Map(data.homework.map((h) => [h.id, h.week]));
  const counts = new Map<number, number>();
  for (const s of awaiting(data)) {
    const week = weekOfHomework.get(s.homeworkId!);
    if (week === undefined || week === data.week) continue;
    counts.set(week, (counts.get(week) ?? 0) + 1);
  }
  return [...counts].sort(([a], [b]) => a - b).map(([week, count]) => ({ week, count }));
}

/** 스탭 위클리: 달성률을 세기 전 주차(1~2주차)에는 "–"와 함께 언제부터 세는지 알려준다. */
export function weeklyRateNote(
  data: WeeklyData,
  startWeek = data.startWeek ?? ACHIEVEMENT_START_WEEK,
): string | null {
  if (data.viewer.role !== "staff" || data.week >= startWeek) return null;
  const [, month, day] = dateOf(startWeek, 0).split("-").map(Number);
  const before = startWeek === 2 ? "1주차는" : `1~${startWeek - 1}주차는`;
  return `${before} 달성률에 넣지 않아요. ${startWeek}주차(${month}월 ${day}일)부터 세요.`;
}
