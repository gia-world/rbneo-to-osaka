import { addMonths, dayName, dayOfMonth, monthGrid, monthName } from "./dates.ts";
import {
  FIRST_TRAINING_DATE,
  isAwaitingCoach,
  isFirstTraining,
  isSaturdayTraining,
  personalTitle,
  members,
  shortTitle,
  withDistance,
  withFirstTraining,
} from "./homework.ts";
import { achievement, percent, type Achievement } from "./homework.ts";
import { sortComments, type RecordView } from "./detail.ts";
import {
  DOT_STATUS_LABEL,
  type Comment,
  type DotStatus,
  type Homework,
  type Submission,
  type User,
} from "./types.ts";
import { formatRpe } from "./record.ts";
import { ACHIEVEMENT_START_WEEK, dateOf, TOTAL_WEEKS, weekOf } from "./weeks.ts";

/** 먼슬리에서 볼 수 있는 달: 훈련 첫 달부터 대회가 있는 달까지 ("2026-12" ~ "2027-02"). */
export const MONTHS: readonly string[] = (() => {
  const first = dateOf(1, 0).slice(0, 7);
  const last = dateOf(TOTAL_WEEKS, 6).slice(0, 7);
  const list = [first];
  while (list[list.length - 1] < last) list.push(addMonths(list[list.length - 1], 1));
  return list;
})();

/** 오늘이 든 달. 훈련 기간 밖이면 가까운 끝 달. */
export function defaultMonth(today: string): string {
  const month = today.slice(0, 7);
  if (month < MONTHS[0]) return MONTHS[0];
  if (month > MONTHS[MONTHS.length - 1]) return MONTHS[MONTHS.length - 1];
  return month;
}

export function isMonth(value: unknown): value is string {
  return typeof value === "string" && MONTHS.includes(value);
}

/** 달력 한 칸에서 한 사람의 표시. 뛴 날짜 기준이다. */
export type DayMark = {
  status: DotStatus;
  /** 숙제와 개인 러닝을 같은 날 함께 했다 ("+") */
  withPersonal: boolean;
  /** 대표로 보여줄 기록 (개인 보기의 글자) */
  submission?: Submission;
  homework?: Homework;
};

/**
 * - done: 그날 숙제를 그날 했다
 * - swapped: 그날 다른 날 숙제를 했다
 * - personal: 그날 개인 러닝만 했다
 * - moved: 그날 숙제를 다른 날 했다 (점선 화살표)
 * - empty: 아무것도 없다
 */
export function dayMark(
  userId: string,
  date: string,
  homework: readonly Homework[],
  submissions: readonly Submission[],
): DayMark {
  const byId = new Map(homework.map((h) => [h.id, h]));
  const mine = submissions.filter((s) => s.userId === userId);
  const onDay = mine.filter((s) => s.runDate === date);
  const hwRuns = onDay.filter((s) => s.homeworkId && byId.has(s.homeworkId));
  const personal = onDay.filter((s) => !s.homeworkId);

  if (hwRuns.length) {
    const own = hwRuns.find((s) => byId.get(s.homeworkId!)!.date === date);
    const submission = own ?? hwRuns[0];
    return {
      status: own ? "done" : "swapped",
      withPersonal: personal.length > 0,
      submission,
      homework: byId.get(submission.homeworkId!),
    };
  }
  // 12월 6일 첫 훈련은 숙제 완료로 보인다 (달성률·개인 러닝 횟수에는 넣지 않는다).
  const first = personal.find(isFirstTraining);
  if (first) return { status: "done", withPersonal: false, submission: first };
  if (personal.length) {
    return { status: "personal", withPersonal: false, submission: personal[0] };
  }
  const movedAway = mine.find(
    (s) => s.homeworkId && byId.get(s.homeworkId)?.date === date && s.runDate !== date,
  );
  if (movedAway) {
    return {
      status: "moved",
      withPersonal: false,
      submission: movedAway,
      homework: byId.get(movedAway.homeworkId!),
    };
  }
  return { status: "empty", withPersonal: false };
}

/** 개인 보기에서 칸에 쓰는 두 줄: "인터벌" / "RPE 8", "→ 수", "개인" / "RPE 3". */
export function markText(mark: DayMark): { main: string; sub: string } | null {
  const { status, submission: s, homework: hw } = mark;
  if (status === "empty" || !s) return null;
  if (status === "moved") return { main: `→ ${dayName(s.runDate)}`, sub: "" };
  if (isFirstTraining(s)) return { main: "첫 훈련", sub: rpeText(s) };
  if (status === "personal") return { main: "개인", sub: rpeText(s) };
  const main = shortTitle(hw!.title);
  if (mark.withPersonal) return { main, sub: "+ 개인" };
  if (status === "swapped") {
    return { main, sub: `${dayName(hw!.date)} ${isSaturdayTraining(hw!) ? "훈련" : "숙제"}` };
  }
  return { main, sub: rpeText(s) };
}

function rpeText(s: Submission): string {
  return s.rpe !== null ? `RPE ${formatRpe(s.rpe)}` : "";
}

/** 그 달 숙제만으로 낸 달성률 (계산 규칙은 achievement와 같다). */
export function monthAchievement(
  user: string | Pick<User, "id" | "startWeek">,
  month: string,
  homework: readonly Homework[],
  submissions: readonly Submission[],
  today: string,
  startWeek = ACHIEVEMENT_START_WEEK,
): Achievement {
  const inMonth = withFirstTraining(homework).filter((h) => h.date.startsWith(month));
  return achievement(user, inMonth, submissions, today, startWeek);
}

/** 그 달에 뛴 개인 러닝 횟수. userId가 없으면 멤버 전체. 첫 훈련 날 기록은 세지 않는다. */
export function personalRuns(
  month: string,
  submissions: readonly Submission[],
  users: readonly User[],
  userId?: string,
): number {
  const ids = new Set(userId ? [userId] : members(users).map((m) => m.id));
  return submissions.filter(
    (s) => !s.homeworkId && !isFirstTraining(s) && ids.has(s.userId) && s.runDate.startsWith(month),
  ).length;
}

/** 이 칸을 누를 수 있는지: 기록이 있거나 그날 숙제가 있으면. */
export function canOpenDay(
  date: string,
  homework: readonly Homework[],
  submissions: readonly Submission[],
): boolean {
  return (
    homework.some((h) => h.date === date) ||
    submissions.some(
      (s) => s.runDate === date || homework.some((h) => h.id === s.homeworkId && h.date === date),
    )
  );
}

export type DayRecordView = RecordView & {
  /** 그날 숙제를 다른 날 했다. 줄여서 보여주고 그날로 가는 버튼을 단다. */
  moved: boolean;
};

/** "숙제", "토요 훈련", "화 숙제 대체", "지난주 일 숙제 대체", "개인 러닝 · 5km", "숙제 · 8km" */
export function runLabel(s: Submission, homework: Homework | undefined): string {
  return withDistance(baseRunLabel(s, homework), s.distanceKm);
}

function baseRunLabel(s: Submission, homework: Homework | undefined): string {
  if (!homework) return personalTitle(s);
  const what = isSaturdayTraining(homework) ? "훈련" : "숙제";
  if (s.runDate === homework.date) return isSaturdayTraining(homework) ? "토요 훈련" : "숙제";
  const diff = weekOf(homework.date) - weekOf(s.runDate);
  const prefix = diff < 0 ? "지난주 " : diff > 0 ? "다음 주 " : "";
  return `${prefix}${dayName(homework.date)} ${what} 대체`;
}

/** "수요일에 완료했어요", 다른 주면 "다음 주 월요일에 완료했어요" */
export function movedText(s: Submission, homework: Homework): string {
  const diff = weekOf(s.runDate) - weekOf(homework.date);
  const prefix = diff > 0 ? "다음 주 " : diff < 0 ? "지난주 " : "";
  return `${prefix}${dayName(s.runDate)}요일에 완료했어요`;
}

/**
 * 먼슬리에서 날짜를 눌렀을 때 그날의 기록.
 * 그날 뛴 기록과, 그날 숙제를 다른 날 한 기록(moved)을 멤버 순서로 보여준다.
 * who가 있으면 그 멤버만 보고, 다른 멤버 기록 수를 따로 준다.
 */
export function dayRecords({
  date,
  who,
  viewer,
  users,
  homework,
  submissions,
  comments,
}: {
  date: string;
  who: string | null;
  viewer: User;
  users: readonly User[];
  homework: readonly Homework[];
  submissions: readonly Submission[];
  comments: readonly Comment[];
}): { homework: Homework | undefined; records: DayRecordView[]; others: number } {
  const team = members(users);
  const order = new Map(team.map((m, i) => [m.id, i]));
  const byId = new Map(homework.map((h) => [h.id, h]));
  const isCoach = viewer.role === "coach";

  const onDay = submissions.filter((s) => {
    if (!order.has(s.userId)) return false;
    const hw = s.homeworkId ? byId.get(s.homeworkId) : undefined;
    return s.runDate === date || hw?.date === date;
  });

  const records = onDay
    .filter((s) => who === null || s.userId === who)
    .map((s): DayRecordView => {
      const hw = s.homeworkId ? byId.get(s.homeworkId) : undefined;
      const moved = s.runDate !== date;
      return {
        submission: s,
        user: team[order.get(s.userId)!],
        note: moved ? "" : runLabel(s, hw),
        awaiting: !moved && isCoach && isAwaitingCoach(s, comments, users, hw ? [hw] : []),
        canEdit: !moved && viewer.role === "member" && s.userId === viewer.id,
        photos: s.photos.filter((p) => p.url),
        comments: sortComments(
          comments.filter((c) => c.submissionId === s.id),
          users,
          viewer,
        ),
        moved,
      };
    })
    .sort(
      (a, b) =>
        Number(b.awaiting) - Number(a.awaiting) ||
        order.get(a.user.id)! - order.get(b.user.id)! ||
        // 같은 사람이면 숙제 먼저
        Number(a.submission.homeworkId === null) - Number(b.submission.homeworkId === null),
    );

  return {
    homework: homework.find((h) => h.date === date),
    records,
    others: who === null ? 0 : onDay.filter((s) => s.userId !== who && s.runDate === date).length,
  };
}

export type MonthCellView = {
  date: string;
  /** 스크린리더용: "12월 9일, 지혜 대체 완료" */
  label: string;
  isRace: boolean;
  canOpen: boolean;
  /** 멤버 순서대로 한 명씩 */
  marks: { user: User; mark: DayMark }[];
  /** 개인 보기의 두 줄 글자 */
  text: { main: string; sub: string } | null;
};

/**
 * 먼슬리 한 달 화면. who가 없으면 전체 보기 (팀 달성률, 멤버 전체 개인 러닝).
 * 달력 칸은 월요일부터 7칸씩이고 그 달이 아닌 칸은 null.
 */
export function monthView({
  month,
  who,
  users,
  homework,
  submissions,
  today,
  startWeek = ACHIEVEMENT_START_WEEK,
}: {
  month: string;
  who: string | null;
  users: readonly User[];
  homework: readonly Homework[];
  submissions: readonly Submission[];
  today: string;
  startWeek?: number;
}): {
  rate: number | null;
  /** 개인 보기에서만: 그 멤버의 전체 누적 달성률 (모든 달) */
  cumulativeRate: number | null;
  personalRuns: number;
  members: { user: User; rate: number | null }[];
  cells: (MonthCellView | null)[];
} {
  const team = members(users);
  const rates = team.map((user) => ({
    user,
    // 먼슬리 달성률은 그 달에 내준 숙제 전체로 센다 (달성률 시작 주차 설정과 상관없이).
    // 중간에 들어온 멤버는 들어온 주차부터 센다. startWeek는 개인 보기의 전체 누적에만 쓴다.
    score: monthAchievement(user, month, homework, submissions, today, 1),
  }));
  const total = (who ? rates.filter((r) => r.user.id === who) : rates).reduce(
    (sum, r) => ({ done: sum.done + r.score.done, due: sum.due + r.score.due }),
    { done: 0, due: 0 },
  );
  const raceDate = dateOf(TOTAL_WEEKS, 6);

  const cells = monthGrid(month)
    .flat()
    .map((date): MonthCellView | null => {
      if (!date) return null;
      const marks = team.map((user) => ({
        user,
        mark: dayMark(user.id, date, homework, submissions),
      }));
      const listed = marks.filter(
        ({ user, mark }) => mark.status !== "empty" && (who === null || user.id === who),
      );
      const mine = who ? marks.find(({ user }) => user.id === who)?.mark : undefined;
      return {
        date,
        label: [
          `${monthName(month)} ${dayOfMonth(date)}일`,
          ...listed.map(
            ({ user, mark }) =>
              `${user.name} ${
                mark.submission && isFirstTraining(mark.submission)
                  ? "첫 훈련 숙제 완료"
                  : DOT_STATUS_LABEL[mark.status]
              }${mark.withPersonal ? "와 개인 러닝" : ""}`,
          ),
        ].join(", "),
        isRace: date === raceDate,
        canOpen: canOpenDay(date, homework, submissions),
        marks,
        text: mine ? markText(mine) : null,
      };
    });

  const person = who ? team.find((u) => u.id === who) : undefined;

  return {
    rate: percent(total),
    cumulativeRate: person
      ? percent(achievement(person, withFirstTraining(homework), submissions, today, startWeek))
      : null,
    personalRuns: personalRuns(month, submissions, users, who ?? undefined),
    members: rates.map(({ user, score }) => ({ user, rate: percent(score) })),
    cells,
  };
}

/** 날짜 화면 제목 아래 글자: "숙제: 1,600m × 6", "토요 훈련: 남산 4회전", "숙제: 없음" */
export function dayHeading(homework: Homework | undefined, date?: string): string {
  if (!homework) return date === FIRST_TRAINING_DATE ? "숙제: 첫 훈련" : "숙제: 없음";
  if (homework.kind === "race") return `대회: ${homework.title}`;
  return `${isSaturdayTraining(homework) ? "토요 훈련" : "숙제"}: ${homework.title}`;
}
