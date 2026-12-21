import assert from "node:assert/strict";
import { test } from "node:test";
import { SAMPLE_COMMENTS, SAMPLE_HOMEWORK, SAMPLE_SUBMISSIONS, SAMPLE_USERS } from "./sample.ts";
import type { Role } from "./types.ts";
import { weeklyCards, weeklySummary, type WeeklyData } from "./weekly.ts";

const user = (role: Role) => SAMPLE_USERS.find((u) => u.role === role)!;

function data(role: Role, week = 1, today = "2026-12-12"): WeeklyData {
  return {
    viewer: user(role),
    users: SAMPLE_USERS,
    homework: SAMPLE_HOMEWORK.filter((h) => h.week === week),
    submissions: SAMPLE_SUBMISSIONS,
    comments: SAMPLE_COMMENTS,
    today,
  };
}

const card = (cards: ReturnType<typeof weeklyCards>, dayNumber: number) =>
  cards.find((c) => c.dayNumber === dayNumber)!;

test("멤버는 내 숙제 상태를 본다", () => {
  const cards = weeklyCards(data("member"));
  assert.equal(cards.length, 7);
  assert.equal(card(cards, 8).status, "수요일에 완료");
  assert.equal(card(cards, 9).status, "선택");
  assert.equal(card(cards, 10).status, "완료");
  assert.deepEqual(
    [card(cards, 12).status, card(cards, 12).statusTone, card(cards, 12).tone],
    ["오늘", "accent", "today"],
  );
  assert.equal(card(cards, 7).tone, "rest");
  assert.equal(card(cards, 7).dots, null);
});

test("설명은 첫 줄만 보여준다", () => {
  const cards = weeklyCards(data("member"));
  assert.equal(card(cards, 8).sub, "A조 5:30/km · B조 5:45/km · 회복 90~120초");
});

test("현황표는 멤버 순서대로, 놓치거나 쉬어간 숙제는 빈자리", () => {
  const dots = card(weeklyCards(data("member")), 11).dots!;
  assert.deepEqual(
    dots.map((d) => d.status),
    ["done", "done", "empty", "done", "empty", "done"],
  );
  assert.deepEqual(
    card(weeklyCards(data("member")), 8).dots!.map((d) => d.status),
    ["swapped", "done", "done", "done", "done", "done"],
  );
});

test("다음 주에 대체하면 '다음 주'를 붙이고, 지난 필수 숙제는 '아직 안 올림'", () => {
  const cards = weeklyCards(data("member", 2, "2026-12-21"));
  assert.equal(card(cards, 17).status, "아직 안 올림");
  const moved = SAMPLE_SUBMISSIONS.map((s) =>
    s.userId === "u1" && s.homeworkId === "w2d1" ? { ...s, runDate: "2026-12-21" } : s,
  );
  const next = weeklyCards({ ...data("member", 2, "2026-12-21"), submissions: moved });
  assert.equal(card(next, 15).status, "다음 주 월요일에 완료");
});

test("헤더 숫자: 멤버는 내 필수 숙제, 코치는 코멘트 대기, 스탭은 팀 달성률", () => {
  assert.deepEqual(weeklySummary(data("member")), { value: "3/4", label: "내 필수 숙제" });
  assert.deepEqual(weeklySummary(data("coach")), { value: "20", label: "코멘트 대기" });
  assert.deepEqual(weeklySummary(data("staff")), { value: "95%", label: "팀 달성률" });
});

test("코치 카드에는 그날 코멘트 대기 수, 스탭 카드에는 완료 인원", () => {
  // 화요일: 6명 중 코치 코멘트가 없는 기록 3개
  assert.equal(card(weeklyCards(data("coach")), 8).status, "코멘트 대기 3");
  // 월요일은 휴식이지만 개인 러닝 1개가 있다
  assert.equal(card(weeklyCards(data("coach")), 7).status, "코멘트 대기 1");
  assert.equal(card(weeklyCards(data("staff")), 11).status, "4명 완료");
  assert.equal(card(weeklyCards(data("staff")), 7).status, "");
});

test("숙제가 없는 주", () => {
  assert.deepEqual(weeklyCards(data("member", 5)), []);
  assert.deepEqual(weeklySummary(data("member", 5)), { value: "–", label: "내 필수 숙제" });
  assert.deepEqual(weeklySummary(data("staff", 5)), { value: "–", label: "팀 달성률" });
});
