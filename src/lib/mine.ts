import { dayName, dayOfMonth } from "./dates.ts";
import {
  achievement,
  percent,
  personalTitle,
  withDistance,
  withFirstTraining,
} from "./homework.ts";
import { runLabel } from "./monthly.ts";
import type { Comment, Homework, Submission, User } from "./types.ts";
import { ACHIEVEMENT_START_WEEK, weekName, weekOf, weekRange } from "./weeks.ts";

/**
 * 새 코치 코멘트: 내 기록에 달린 코치 코멘트 중 아직 열어 보지 않은 것.
 * 열어 본 코멘트 id는 seen에 모은다 (Supabase를 붙이면 사람마다 저장).
 * 코멘트가 달린 기록의 id를 돌려준다.
 */
export function newCoachComments(
  viewer: User,
  submissions: readonly Submission[],
  comments: readonly Comment[],
  users: readonly User[],
  seen: ReadonlySet<string>,
): Set<string> {
  if (viewer.role !== "member") return new Set();
  const coachIds = new Set(users.filter((u) => u.role === "coach").map((u) => u.id));
  const mine = new Set(submissions.filter((s) => s.userId === viewer.id).map((s) => s.id));
  return new Set(
    comments
      .filter((c) => mine.has(c.submissionId) && coachIds.has(c.authorId) && !seen.has(c.id))
      .map((c) => c.submissionId),
  );
}

/** 이 기록들을 열었을 때 본 것으로 표시할 코치 코멘트 id (내 기록만). */
export function coachCommentsToSee(
  viewer: User,
  submissionIds: readonly string[],
  submissions: readonly Submission[],
  comments: readonly Comment[],
  users: readonly User[],
): string[] {
  const coachIds = new Set(users.filter((u) => u.role === "coach").map((u) => u.id));
  const mine = new Set(
    submissions
      .filter((s) => s.userId === viewer.id && submissionIds.includes(s.id))
      .map((s) => s.id),
  );
  return comments
    .filter((c) => mine.has(c.submissionId) && coachIds.has(c.authorId))
    .map((c) => c.id);
}

export type MineFilter = "all" | "homework" | "personal";

export type MineCard = {
  submission: Submission;
  dayName: string;
  dayNumber: number;
  title: string;
  /** "숙제", "토요 훈련", "화 숙제 대체", 개인 러닝이면 거리 */
  kind: string;
  /** 코치 코멘트 하나 (맨 처음 것) */
  coachComment: string;
  isNew: boolean;
};

export type MineView = {
  rate: string;
  count: string;
  averageRpe: string;
  groups: { week: number; title: string; range: string; cards: MineCard[] }[];
};

/**
 * 내 기록: 위쪽 요약(숙제 달성률, 올린 기록, 평균 RPE)은 필터와 상관없이 전체로 센다.
 * 카드는 뛴 날짜가 최근인 것부터, 같은 날이면 숙제를 먼저 두고 주차로 묶는다.
 */
export function mineView({
  viewer,
  users,
  homework,
  submissions,
  comments,
  today,
  filter,
  seen,
  startWeek = ACHIEVEMENT_START_WEEK,
}: {
  viewer: User;
  users: readonly User[];
  homework: readonly Homework[];
  submissions: readonly Submission[];
  comments: readonly Comment[];
  today: string;
  filter: MineFilter;
  seen: ReadonlySet<string>;
  startWeek?: number;
}): MineView {
  const byId = new Map(homework.map((h) => [h.id, h]));
  const coachIds = new Set(users.filter((u) => u.role === "coach").map((u) => u.id));
  const fresh = newCoachComments(viewer, submissions, comments, users, seen);
  const mine = submissions
    .filter((s) => s.userId === viewer.id)
    .sort(
      (a, b) =>
        b.runDate.localeCompare(a.runDate) ||
        Number(a.homeworkId === null) - Number(b.homeworkId === null),
    );
  const rated = mine.filter((s) => s.rpe !== null);
  const rate = percent(
    achievement(viewer, withFirstTraining(homework), submissions, today, startWeek),
  );

  const groups: MineView["groups"] = [];
  for (const s of mine) {
    if (filter === "homework" && !s.homeworkId) continue;
    if (filter === "personal" && s.homeworkId) continue;
    const hw = s.homeworkId ? byId.get(s.homeworkId) : undefined;
    const week = weekOf(s.runDate);
    let group = groups.find((g) => g.week === week);
    if (!group) {
      group = { week, title: weekName(week), range: weekRange(week), cards: [] };
      groups.push(group);
    }
    group.cards.push({
      submission: s,
      dayName: dayName(s.runDate),
      dayNumber: dayOfMonth(s.runDate),
      title: hw ? hw.title : personalTitle(s),
      kind: hw ? runLabel(s, hw) : withDistance("", s.distanceKm),
      coachComment:
        comments.find((c) => c.submissionId === s.id && coachIds.has(c.authorId))?.body ?? "",
      isNew: fresh.has(s.id),
    });
  }

  return {
    rate: rate === null ? "–" : `${rate}%`,
    count: `${mine.length}회`,
    averageRpe: rated.length
      ? (rated.reduce((sum, s) => sum + s.rpe!, 0) / rated.length).toFixed(1)
      : "–",
    groups,
  };
}
