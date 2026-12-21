import assert from "node:assert/strict";
import { test } from "node:test";
import {
  addDays,
  dayIndex,
  dayName,
  dayOfMonth,
  isDateString,
  mondayOf,
  todayInSeoul,
} from "./dates.ts";

test("요일은 월요일이 0이다", () => {
  assert.equal(dayIndex("2026-12-07"), 0);
  assert.equal(dayIndex("2026-12-13"), 6);
  assert.equal(dayName("2026-12-09"), "수");
});

test("달과 해를 넘겨 날짜를 더한다", () => {
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
  assert.equal(addDays("2027-01-03", -7), "2026-12-27");
  assert.equal(dayOfMonth("2027-01-03"), 3);
});

test("그 주의 월요일을 찾는다", () => {
  assert.equal(mondayOf("2026-12-13"), "2026-12-07");
  assert.equal(mondayOf("2027-01-01"), "2026-12-28");
});

test("날짜 형식이 아니면 거른다", () => {
  assert.equal(isDateString("2026-12-12"), true);
  assert.equal(isDateString("2026-12-1"), false);
  assert.equal(isDateString("2026-13-40"), false);
  assert.equal(isDateString(undefined), false);
});

test("오늘은 한국 시간 기준이다", () => {
  // UTC 12월 20일 16시 = 한국 12월 21일 새벽 1시
  assert.equal(todayInSeoul(new Date("2026-12-20T16:00:00Z")), "2026-12-21");
});
