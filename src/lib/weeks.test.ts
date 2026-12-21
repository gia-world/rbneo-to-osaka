import assert from "node:assert/strict";
import { test } from "node:test";
import { clampWeek, dateOf, weekName, weekOf, weekRange, weekStartShort } from "./weeks.ts";

test("1주차는 2026년 12월 7일 월요일에 시작한다", () => {
  assert.equal(dateOf(1, 0), "2026-12-07");
  assert.equal(new Date(`${dateOf(1, 0)}T00:00:00Z`).getUTCDay(), 1);
});

test("해가 바뀌는 주도 날짜가 이어진다", () => {
  assert.equal(weekRange(4), "12월 28일 – 1월 3일");
  assert.equal(weekRange(12), "2월 22일 – 28일");
  assert.equal(weekStartShort(5), "1/4~");
});

test("날짜로 주차를 찾고, 기간 밖이면 가장 가까운 주차를 준다", () => {
  assert.equal(weekOf("2026-12-13"), 1);
  assert.equal(weekOf("2026-12-14"), 2);
  assert.equal(weekOf("2026-12-21"), 3);
  assert.equal(weekOf("2026-11-01"), 1);
  assert.equal(weekOf("2027-05-01"), 12);
});

test("주차는 1과 12 사이를 벗어나지 않는다", () => {
  assert.equal(clampWeek(0), 1);
  assert.equal(clampWeek(13), 12);
  assert.equal(weekName(3), "WEEK 03");
});
