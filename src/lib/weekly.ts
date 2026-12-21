import { dayName, dayOfMonth, mondayOf } from "./dates.ts";
import {
  achievement,
  homeworkState,
  isAwaitingCoach,
  isCompleted,
  members,
  percent,
  teamAchievement,
} from "./homework.ts";
import type { Comment, DotStatus, Homework, MemberColor, Submission, User } from "./types.ts";

export type WeeklyData = {
  viewer: User;
  users: readonly User[];
  /** 고른 주의 숙제 */
  homework: readonly Homework[];
  submissions: readonly Submission[];
  comments: readonly Comment[];
  today: string;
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
  tone: "plain" | "today" | "rest";
  status: string;
  statusTone: "accent" | "ink";
  /** 휴식 숙제에는 현황표를 두지 않는다. */
  dots: MemberDot[] | null;
};

/** 위클리 카드에 붙는 상태 글자. 멤버는 내 상태, 코치는 코멘트 대기, 스탭은 완료 인원. */
function cardStatus(hw: Homework, data: WeeklyData): Pick<DayCardView, "status" | "statusTone"> {
  const { viewer, users, submissions, comments, today } = data;

  if (viewer.role === "coach") {
    const waiting = submissionsOfDay(hw, submissions).filter((s) =>
      isAwaitingCoach(s, comments, users),
    ).length;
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
    case "swapped": {
      const runDate = submission!.runDate;
      const nextWeek = mondayOf(runDate) > mondayOf(hw.date) ? "다음 주 " : "";
      return { status: `${nextWeek}${dayName(runDate)}요일에 완료`, statusTone: "ink" };
    }
    case "rest":
      return { status: "쉬어감", statusTone: "ink" };
    case "missed":
      return { status: "아직 안 올림", statusTone: "ink" };
    case "pending": {
      const status = hw.date === today ? "오늘" : hw.kind === "optional" ? "선택" : "";
      return { status, statusTone: "accent" };
    }
  }
}

/** 그 숙제에 올라온 기록과, 그날 뛴 개인 러닝. */
function submissionsOfDay(hw: Homework, submissions: readonly Submission[]): Submission[] {
  return submissions.filter(
    (s) => s.homeworkId === hw.id || (s.homeworkId === null && s.runDate === hw.date),
  );
}

export function weeklyCards(data: WeeklyData): DayCardView[] {
  const { users, submissions, today } = data;
  return [...data.homework]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((hw) => ({
      homeworkId: hw.id,
      date: hw.date,
      dayName: dayName(hw.date),
      dayNumber: dayOfMonth(hw.date),
      title: hw.title,
      sub: [hw.description.split("\n")[0], hw.edited ? "수정됨" : ""].filter(Boolean).join(" · "),
      tone: hw.date === today ? "today" : hw.kind === "rest" ? "rest" : "plain",
      ...cardStatus(hw, data),
      dots:
        hw.kind === "rest"
          ? null
          : members(users).map((m) => ({
              userId: m.id,
              name: m.name,
              color: m.color!,
              // 위클리에서는 놓친 숙제와 쉬어간 숙제도 아직 안 한 숙제처럼 빈자리로 둔다.
              status: dotStatus(homeworkState(hw, m.id, submissions, today).state),
            })),
    }));
}

function dotStatus(state: ReturnType<typeof homeworkState>["state"]): DotStatus {
  if (state === "done") return "done";
  if (state === "swapped") return "swapped";
  return "empty";
}

/** 헤더 오른쪽 숫자. 멤버: 내 필수 숙제, 코치: 코멘트 대기, 스탭: 팀 달성률. */
export function weeklySummary(data: WeeklyData): { value: string; label: string } {
  const { viewer, users, homework, submissions, comments, today } = data;

  if (viewer.role === "coach") {
    const ids = new Set(homework.map((h) => h.id));
    const dates = new Set(homework.map((h) => h.date));
    const waiting = submissions.filter(
      (s) =>
        (s.homeworkId === null ? dates.has(s.runDate) : ids.has(s.homeworkId)) &&
        isAwaitingCoach(s, comments, users),
    ).length;
    return { value: String(waiting), label: "코멘트 대기" };
  }

  if (viewer.role === "staff") {
    const rate = percent(teamAchievement(users, homework, submissions, today));
    return { value: rate === null ? "–" : `${rate}%`, label: "팀 달성률" };
  }

  const required = homework.filter((h) => h.kind === "required");
  if (!required.length) return { value: "–", label: "내 필수 숙제" };
  const { done } = achievement(viewer.id, required, submissions, today);
  return { value: `${done}/${required.length}`, label: "내 필수 숙제" };
}
