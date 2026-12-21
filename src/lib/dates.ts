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

export function dayName(date: string): (typeof DAY_NAMES)[number] {
  return DAY_NAMES[dayIndex(date)];
}

export function dayOfMonth(date: string): number {
  return Number(date.slice(8, 10));
}

export function mondayOf(date: string): string {
  return addDays(date, -dayIndex(date));
}

/** 한국 시간 기준 오늘. */
export function todayInSeoul(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(now);
}
