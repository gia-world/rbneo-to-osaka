import { dayName, dayOfMonth } from "./dates.ts";
import {
  FIRST_TRAINING_DATE,
  isFirstTraining,
  isSaturdayTraining,
  shortTitle,
} from "./homework.ts";
import type { Homework, Submission, User } from "./types.ts";
import { linkTo } from "./viewer.ts";
import { TOTAL_WEEKS, dateOf, weekOf } from "./weeks.ts";

/** "어떤 숙제인가요?"에서 숙제가 아닌 기록을 고르는 값 */
export const NOT_HOMEWORK = "none";

export type RecordDay = { date: string; dayName: string; dayNumber: number; isFuture: boolean };

/** "언제 뛰었나요?"에 보여줄 주차의 월~일. 아직 오지 않은 날은 누를 수 없다. */
export function recordDays(week: number, today: string): RecordDay[] {
  return Array.from({ length: 7 }, (_, i) => {
    const date = dateOf(week, i);
    return { date, dayName: dayName(date), dayNumber: dayOfMonth(date), isFuture: date > today };
  });
}

/** 날짜 고르기에서 점을 찍을 날: 내가 이미 기록을 올린 날(뛴 날짜). 받아 둔 기록만 쓴다. */
export function recordedDates(
  submissions: readonly Pick<Submission, "userId" | "runDate">[],
  userId: string,
): Set<string> {
  return new Set(submissions.filter((s) => s.userId === userId).map((s) => s.runDate));
}

/** 기록할 수 있는 첫날: 훈련이 시작된 1주차 월요일 (2026-12-07). */
export const RECORD_FIRST_DATE = dateOf(1, 0);

/**
 * 이 사람이 기록 올리기에서 고를 수 있는 첫날.
 * 1주차부터 함께한 멤버가 12월 6일 첫 훈련을 아직 올리지 않았으면 12월 6일(첫 훈련 숙제가 그 사람에게 나갔다).
 * 이미 올렸거나 나중에 들어온 멤버는 12월 7일. 고치는 기록 자신은 빼고 본다.
 */
export function recordFirstDate(
  user: Pick<User, "id" | "startWeek">,
  submissions: readonly Pick<Submission, "id" | "userId" | "homeworkId" | "runDate">[],
  editingId: string | null = null,
): string {
  if (user.startWeek !== 1) return RECORD_FIRST_DATE;
  const done = submissions.some(
    (s) => s.userId === user.id && s.id !== editingId && isFirstTraining(s),
  );
  return done ? RECORD_FIRST_DATE : FIRST_TRAINING_DATE;
}

/** 사진 칸 하나에 올릴 수 있는 장수 */
export const PHOTO_LIMIT = 5;

export type HomeworkGroup = {
  week: number;
  /** 아직 인증하지 않은 숙제 */
  items: Homework[];
  /** 그 주 숙제가 등록되어 있는지 */
  registered: boolean;
};

export type HomeworkChoices = {
  /** 뛴 날짜가 속한 주. 그날 숙제가 맨 위, 아직 날짜가 안 된 숙제는 아래. */
  thisWeek: Homework[];
  /** "목록에 없나요?"를 누르면 보이는 앞뒤 주. 1주차 앞, 12주차 뒤는 없다. */
  lastWeek: HomeworkGroup | null;
  nextWeek: HomeworkGroup | null;
};

/**
 * 고를 수 있는 숙제. 뛴 날짜가 속한 주와 앞뒤 한 주까지 인정한다 (올린 날은 상관없다).
 * 휴식과 이미 인증한 숙제는 빼고, 대회는 그날 뛴 기록만 연결할 수 있다.
 */
export function homeworkChoices({
  userId,
  runDate,
  today,
  homework,
  submissions,
  editingId = null,
}: {
  userId: string;
  runDate: string;
  today: string;
  homework: readonly Homework[];
  submissions: readonly Submission[];
  /** 수정 중인 기록이 연결한 숙제는 남은 숙제로 본다. */
  editingId?: string | null;
}): HomeworkChoices {
  const done = new Set(
    submissions
      .filter((s) => s.userId === userId && s.homeworkId && s.id !== editingId)
      .map((s) => s.homeworkId),
  );
  const open = (hw: Homework) =>
    hw.kind !== "rest" && !done.has(hw.id) && (hw.kind !== "race" || hw.date === runDate);
  const byDate = (a: Homework, b: Homework) => a.date.localeCompare(b.date);
  const runWeek = weekOf(runDate);

  const group = (week: number): HomeworkGroup | null => {
    if (week < 1 || week > TOTAL_WEEKS) return null;
    const all = homework.filter((h) => h.week === week);
    return { week, items: all.filter(open).sort(byDate), registered: all.length > 0 };
  };

  const rank = (hw: Homework) => (hw.date === runDate ? 0 : hw.date > today ? 2 : 1);
  const thisWeek = homework
    .filter((h) => h.week === runWeek && open(h))
    .sort((a, b) => rank(a) - rank(b) || byDate(a, b));

  return { thisWeek, lastWeek: group(runWeek - 1), nextWeek: group(runWeek + 1) };
}

/** 고른 적이 없을 때: 그날 숙제가 남아 있으면 그 숙제, 아니면 "숙제 아님". */
export function defaultHomeworkId(thisWeek: readonly Homework[], runDate: string): string {
  return thisWeek.find((hw) => hw.date === runDate)?.id ?? NOT_HOMEWORK;
}

/** 뛴 날 기준 다른 주면 "지난주 ", "다음 주 " */
function weekPrefix(homework: Homework, runDate: string): string {
  const diff = homework.week - weekOf(runDate);
  return diff < 0 ? "지난주 " : diff > 0 ? "다음 주 " : "";
}

/**
 * 숙제 목록의 한 줄. 다른 주 숙제는 "다음 주 목 · Zone 2 12km"처럼 앞에 주를 붙인다.
 * note는 오른쪽 작은 글자 (대회, 선택 숙제, 토요 훈련, 이날 숙제).
 * "다른 주 숙제" 창처럼 위에 이미 주가 적혀 있으면 showWeek를 끈다.
 */
export function homeworkOption(
  homework: Homework,
  runDate: string,
  showWeek = true,
): { value: string; label: string; note?: string } {
  const title = homework.kind === "optional" ? shortTitle(homework.title) : homework.title;
  const note =
    homework.kind === "race"
      ? "대회"
      : homework.kind === "optional"
        ? "선택 숙제"
        : isSaturdayTraining(homework)
          ? "토요 훈련"
          : homework.date === runDate
            ? "이날 숙제"
            : undefined;
  return {
    value: homework.id,
    label: `${showWeek ? weekPrefix(homework, runDate) : ""}${dayName(homework.date)} · ${title}`,
    note,
  };
}

/**
 * 다른 날 숙제를 고르면 고른 줄 안에 보여주는 대체 안내.
 * "화요일 숙제를 수요일에 대체한 것으로 표시돼요.", 다른 주 숙제면 뛴 날에 "이번 주"를 붙인다.
 */
export function swapMessage(homework: Homework, runDate: string): string | null {
  if (homework.date === runDate) return null;
  const prefix = weekPrefix(homework, runDate);
  const what = isSaturdayTraining(homework) ? "훈련을" : "숙제를";
  const when = `${prefix ? "이번 주 " : ""}${dayName(runDate)}요일에`;
  return `${prefix}${dayName(homework.date)}요일 ${what} ${when} 대체한 것으로 표시돼요.`;
}

/** RPE는 1~10을 0.5 단위로 고른다. */
export const RPE_MIN = 1;
export const RPE_MAX = 10;
export const RPE_STEP = 0.5;
/** 아직 고르지 않았을 때 슬라이더 손잡이를 두는 자리 (가운데) */
export const RPE_EMPTY_POSITION = 5.5;

/** 7 → "7.0", 7.5 → "7.5". 화면 어디서든 RPE는 소수 한 자리로 쓴다. */
export function formatRpe(rpe: number): string {
  return rpe.toFixed(1);
}

/** 슬라이더 옆에 쓰는 뜻. 고르지 않았으면 숙제는 고르라고, 개인 러닝은 안 골라도 된다고. */
export function rpeWord(rpe: number | null, optional = false): string {
  if (!rpe) return optional ? "안 골라도 돼요" : "밀어서 골라 주세요";
  if (rpe < 3) return "아주 쉬움";
  if (rpe < 5) return "편안함";
  if (rpe < 7) return "조금 힘듦";
  if (rpe < 9) return "힘듦";
  return "최대에 가까움";
}

/** 빈칸이면 null, 숫자가 아니면 undefined. */
export function parseDistance(text: string): number | null | undefined {
  const value = text.trim().replace(",", ".");
  if (!value) return null;
  const km = Number(value);
  return Number.isFinite(km) && km > 0 && km < 1000 ? Math.round(km * 100) / 100 : undefined;
}

export type RecordCheck = { result: "ok" } | { result: "error"; message: string };

export function checkRecord({
  hasRecordPhoto,
  isHomework,
  rpe,
  distanceText,
}: {
  hasRecordPhoto: boolean;
  isHomework: boolean;
  rpe: number | null;
  distanceText: string;
}): RecordCheck {
  if (!hasRecordPhoto) return { result: "error", message: "기록 캡처를 먼저 추가해 주세요." };
  if (isHomework && !rpe) return { result: "error", message: "RPE를 골라 주세요." };
  if (parseDistance(distanceText) === undefined) {
    return { result: "error", message: "거리는 숫자로 적어 주세요." };
  }
  // 상세 심박은 선택이라 없어도 바로 올린다 (안내하느라 두 번 누르게 하지 않는다).
  return { result: "ok" };
}

/** 올리거나 고친 뒤 잠깐 보이는 안내. */
export function recordToast(
  homework: Homework | null,
  editing = false,
  firstTraining = false,
): string {
  if (editing) return "기록을 수정했어요";
  if (firstTraining) return "첫 훈련을 기록했어요";
  if (!homework) return "숙제 외 러닝을 기록했어요";
  if (homework.kind === "race") return "대회 기록을 올렸어요";
  return `${isSaturdayTraining(homework) ? "훈련" : "숙제"} 완료! 칸을 채웠어요`;
}

export type RecordDraft = {
  runDate: string;
  homeworkId: string;
  recordPhotos: string[];
  heartPhotos: string[];
  rpe: number | null;
  distance: string;
  memo: string;
};

/** 처음 상태와 달라졌으면 쓰던 내용이 있는 것으로 본다. */
export function isDraftChanged(draft: RecordDraft, initial: RecordDraft): boolean {
  return (Object.keys(initial) as (keyof RecordDraft)[]).some((key) => {
    if (key === "memo" || key === "distance") return draft[key].trim() !== initial[key].trim();
    if (key === "recordPhotos" || key === "heartPhotos") {
      return draft[key].join("\n") !== initial[key].join("\n");
    }
    return draft[key] !== initial[key];
  });
}

/** 대회 기록 올리기의 목록 아래 안내. 대회는 그날 뛴 기록으로만 올린다. */
export function raceRecordNote(runDate: string, raceDate = dateOf(TOTAL_WEEKS, 6)): string {
  if (runDate === raceDate) return "대회 기록은 달성률에 넣지 않아요.";
  const [, month, day] = raceDate.split("-").map(Number);
  return `오사카 마라톤은 ${month}월 ${day}일에 뛴 기록으로만 올릴 수 있어요.`;
}

/**
 * 기록을 저장한 뒤 갈 곳.
 * - 새 기록: 그 기록이 속한 주의 위클리 (방금 채운 칸이 보이게)
 * - 수정: 그 기록의 상세 (숙제면 숙제 상세, 개인 러닝이면 그날 먼슬리 상세)
 */
export function afterSaveHref({
  editing,
  homework,
  runDate,
  query,
}: {
  editing: boolean;
  homework: Homework | null;
  runDate: string;
  query: string;
}): string {
  if (editing) {
    return homework ? linkTo(`/week/${homework.id}`, query) : linkTo(`/month/${runDate}`, query);
  }
  return linkTo("/week", query, { week: weekOf(homework?.date ?? runDate) });
}
