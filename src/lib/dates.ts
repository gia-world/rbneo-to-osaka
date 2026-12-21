import { DAY_NAMES } from "./weeks.ts";

/** 날짜는 모두 "YYYY-MM-DD" 문자열로 다룬다. 시간대 때문에 하루가 밀리지 않게 UTC로 계산한다. */
const DAY = 86_400_000;

function toTime(date: string): number {
  return Date.parse(`${date}T00:00:00Z`);
}

export function isDateString(value: unknown): value is string {
  return (
    typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(toTime(value))
  );
}

export function addDays(date: string, days: number): string {
  return new Date(toTime(date) + days * DAY).toISOString().slice(0, 10);
}

/** 월요일이 0, 일요일이 6. */
export function dayIndex(date: string): number {
  return (new Date(toTime(date)).getUTCDay() + 6) % 7;
}

/** 화·토는 주요 훈련 요일이라 먼슬리에서 칸 바탕을 옅게 칠한다. */
export const KEY_DAY_INDEXES: readonly number[] = [1, 5];

export function isKeyDay(date: string): boolean {
  return KEY_DAY_INDEXES.includes(dayIndex(date));
}

export function dayName(date: string): (typeof DAY_NAMES)[number] {
  return DAY_NAMES[dayIndex(date)];
}

export function dayOfMonth(date: string): number {
  return Number(date.slice(8, 10));
}

export function mondayOf(date: string): string {
  return addDays(date, -dayIndex(date));
}

/** "2026-12" 같은 달의 달력. 월요일부터 한 줄에 7칸, 그 달이 아닌 칸은 null. */
export function monthGrid(month: string): (string | null)[][] {
  const first = `${month}-01`;
  const days: (string | null)[] = Array.from({ length: dayIndex(first) }, () => null);
  for (let date = first; date.startsWith(month); date = addDays(date, 1)) days.push(date);
  while (days.length % 7) days.push(null);
  return Array.from({ length: days.length / 7 }, (_, i) => days.slice(i * 7, i * 7 + 7));
}

/** "2026-12"에서 delta만큼 옮긴 달. */
export function addMonths(month: string, delta: number): string {
  const [year, m] = month.split("-").map(Number);
  const index = year * 12 + (m - 1) + delta;
  return `${Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, "0")}`;
}

/** "2026-12" → "12월" */
export function monthName(month: string): string {
  return `${Number(month.slice(5, 7))}월`;
}

/** 한국 시간 기준 오늘. */
export function todayInSeoul(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(now);
}
