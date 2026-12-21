import { addDays, dayName, dayOfMonth, mondayOf } from "./dates.ts";
import { isSaturdayTraining, shortTitle } from "./homework.ts";
import type { Homework, Submission } from "./types.ts";

/** "어떤 숙제인가요?"에서 숙제가 아닌 기록을 고르는 값 */
export const NOT_HOMEWORK = "none";

export type RecordDay = { date: string; dayName: string; dayNumber: number; isFuture: boolean };

/** "언제 뛰었나요?": 오늘이 있는 주의 월~일. */
export function recordDays(today: string): RecordDay[] {
  const monday = mondayOf(today);
  return Array.from({ length: 7 }, (_, i) => {
    const date = addDays(monday, i);
    return { date, dayName: dayName(date), dayNumber: dayOfMonth(date), isFuture: date > today };
  });
}

/**
 * 아직 인증하지 않은 숙제. 뛴 날짜가 있는 주와 인정 기간 안의 지난주 숙제만 넣는다.
 * 그날 숙제가 맨 위, 아직 날짜가 안 된 숙제는 맨 아래.
 */
export function remainingHomework({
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
}): Homework[] {
  const from = addDays(mondayOf(runDate), -7);
  const to = addDays(mondayOf(runDate), 6);
  const done = new Set(
    submissions
      .filter((s) => s.userId === userId && s.homeworkId && s.id !== editingId)
      .map((s) => s.homeworkId),
  );
  const rank = (hw: Homework) => (hw.date === runDate ? 0 : hw.date > today ? 2 : 1);
  return homework
    .filter((hw) => hw.kind !== "rest" && hw.date >= from && hw.date <= to && !done.has(hw.id))
    .sort((a, b) => rank(a) - rank(b) || a.date.localeCompare(b.date));
}

/** 그날 숙제가 남아 있으면 그 숙제, 아니면 "숙제 아님". */
export function defaultHomeworkId(remaining: readonly Homework[], runDate: string): string {
  return remaining.find((hw) => hw.date === runDate)?.id ?? NOT_HOMEWORK;
}

/** "화요일", 뛴 날짜보다 앞 주면 "지난주 화요일"처럼. */
function dayLabel(homework: Homework, runDate: string): string {
  const lastWeek = mondayOf(homework.date) < mondayOf(runDate) ? "지난주 " : "";
  return `${lastWeek}${dayName(homework.date)}`;
}

export function homeworkOption(
  homework: Homework,
  runDate: string,
): { value: string; label: string; note?: string } {
  const title = homework.kind === "optional" ? shortTitle(homework.title) : homework.title;
  const note =
    homework.kind === "optional"
      ? "선택 숙제"
      : isSaturdayTraining(homework)
        ? "토요 훈련"
        : homework.date === runDate
          ? "이날 숙제"
          : undefined;
  return { value: homework.id, label: `${dayLabel(homework, runDate)} · ${title}`, note };
}

/** 다른 날 숙제를 고르면 대체로 표시된다는 안내. */
export function swapMessage(homework: Homework, runDate: string): string | null {
  if (homework.date === runDate) return null;
  const what = isSaturdayTraining(homework) ? "훈련을" : "숙제를";
  return `${dayLabel(homework, runDate)}요일 ${what} ${dayName(runDate)}요일에 대체한 것으로 표시돼요.`;
}

export function rpeWord(rpe: number | null): string {
  if (!rpe) return "1 아주 쉬움 – 10 최대";
  const word =
    rpe < 3
      ? "아주 쉬움"
      : rpe < 5
        ? "편안함"
        : rpe < 7
          ? "조금 힘듦"
          : rpe < 9
            ? "힘듦"
            : "최대에 가까움";
  return `${rpe} ${word}`;
}

/** 빈칸이면 null, 숫자가 아니면 undefined. */
export function parseDistance(text: string): number | null | undefined {
  const value = text.trim().replace(",", ".");
  if (!value) return null;
  const km = Number(value);
  return Number.isFinite(km) && km > 0 && km < 1000 ? Math.round(km * 100) / 100 : undefined;
}

export type RecordCheck =
  | { result: "ok" }
  | { result: "error"; message: string }
  /** 상세 심박 없이 올리려고 할 때 한 번만 알려준다. */
  | { result: "nudge" };

export function checkRecord({
  hasRecordPhoto,
  hasHeartPhoto,
  isHomework,
  rpe,
  distanceText,
  nudged,
}: {
  hasRecordPhoto: boolean;
  hasHeartPhoto: boolean;
  isHomework: boolean;
  rpe: number | null;
  distanceText: string;
  nudged: boolean;
}): RecordCheck {
  if (!hasRecordPhoto) return { result: "error", message: "기록 캡처를 먼저 추가해 주세요." };
  if (isHomework && !rpe) return { result: "error", message: "RPE를 골라 주세요." };
  if (!isHomework && parseDistance(distanceText) === undefined) {
    return { result: "error", message: "거리는 숫자로 적어 주세요." };
  }
  if (!hasHeartPhoto && !nudged) return { result: "nudge" };
  return { result: "ok" };
}

/** 올린 뒤 위클리에 잠깐 보이는 안내. */
export function recordToast(homework: Homework | null, status: Submission["status"]): string {
  if (status === "rest") return "이번엔 쉬어가요. 달성률에서는 빠져요";
  if (!homework) return "숙제 외 러닝을 기록했어요";
  return `${isSaturdayTraining(homework) ? "훈련" : "숙제"} 완료! 칸을 채웠어요`;
}
