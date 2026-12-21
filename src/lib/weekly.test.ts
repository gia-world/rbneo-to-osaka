import assert from "node:assert/strict";
import { test } from "node:test";
import { SAMPLE_COMMENTS, SAMPLE_HOMEWORK, SAMPLE_SUBMISSIONS, SAMPLE_USERS } from "./sample.ts";
import type { Role } from "./types.ts";
import { otherWeeksAwaiting, weeklyCards, weeklySummary, type WeeklyData } from "./weekly.ts";

const user = (role: Role) => SAMPLE_USERS.find((u) => u.role === role)!;

function data(role: Role, week = 1, today = "2026-12-12"): WeeklyData {
  return {
    viewer: user(role),
    users: SAMPLE_USERS,
    homework: SAMPLE_HOMEWORK,
    week,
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
  assert.deepEqual(
    card(weeklyCards(data("member")), 11).dots!.map((d) => d.status),
    ["done", "done", "empty", "done", "empty", "done"],
  );
  assert.deepEqual(
    card(weeklyCards(data("member")), 8).dots!.map((d) => d.status),
    ["swapped", "done", "done", "done", "done", "done"],
  );
});

test("다른 주에 대체하면 '지난주', '다음 주'를 붙이고, 지난 필수 숙제는 '아직 안 올림'", () => {
  assert.equal(card(weeklyCards(data("member", 2, "2026-12-21")), 17).status, "아직 안 올림");
  const moved = SAMPLE_SUBMISSIONS.map((s) =>
    s.userId === "u1" && s.homeworkId === "w2d1" ? { ...s, runDate: "2026-12-21" } : s,
  );
  const next = weeklyCards({ ...data("member", 2, "2026-12-21"), submissions: moved });
  assert.equal(card(next, 15).status, "다음 주 월요일에 완료");
  const early = SAMPLE_SUBMISSIONS.map((s) =>
    s.userId === "u1" && s.homeworkId === "w2d1" ? { ...s, runDate: "2026-12-13" } : s,
  );
  const prev = weeklyCards({ ...data("member", 2, "2026-12-21"), submissions: early });
  assert.equal(card(prev, 15).status, "지난주 일요일에 완료");
});

test("대회 날은 배지를 붙인다", () => {
  const cards = weeklyCards(data("member", 12, "2027-02-27"));
  const race = card(cards, 28);
  assert.deepEqual([race.title, race.badge], ["오사카 마라톤", "race"]);
  assert.equal(card(cards, 27).badge, null);
});

test("멤버 헤더: 그 주 필수 숙제 중 완료한 수 (미리 한 숙제도 센다)", () => {
  assert.deepEqual(weeklySummary(data("member")), { value: "3/4", label: "내 필수 숙제" });
  const early = [
    ...SAMPLE_SUBMISSIONS,
    { ...SAMPLE_SUBMISSIONS[0], id: "x", homeworkId: "w3d1", runDate: "2026-12-21" },
  ];
  assert.deepEqual(weeklySummary({ ...data("member", 3, "2026-12-21"), submissions: early }), {
    value: "1/4",
    label: "내 필수 숙제",
  });
});

test("코치 헤더는 모든 주차의 코멘트 대기, 다른 주의 대기는 따로 알려준다", () => {
  assert.deepEqual(weeklySummary(data("coach")), { value: "35", label: "코멘트 대기" });
  assert.deepEqual(weeklySummary(data("coach", 5)), { value: "35", label: "코멘트 대기" });
  assert.deepEqual(otherWeeksAwaiting(data("coach")), [{ week: 2, count: 18 }]);
  assert.deepEqual(otherWeeksAwaiting(data("coach", 3)), [
    { week: 1, count: 17 },
    { week: 2, count: 18 },
  ]);
});

test("스탭 헤더는 그 주 팀 달성률", () => {
  assert.deepEqual(weeklySummary(data("staff")), { value: "83%", label: "팀 달성률" });
});

test("코치 카드에는 숙제 기록의 코멘트 대기 수, 스탭 카드에는 완료 인원", () => {
  // 화요일: 6명 중 코치 코멘트가 없는 기록 3개
  assert.equal(card(weeklyCards(data("coach")), 8).status, "코멘트 대기 3");
  // 월요일 개인 러닝은 세지 않는다
  assert.equal(card(weeklyCards(data("coach")), 7).status, "");
  // 금요일: 쉬어감은 세지 않는다 (지혜는 코치 코멘트를 받았다)
  assert.equal(card(weeklyCards(data("coach")), 11).status, "코멘트 대기 3");
  assert.equal(card(weeklyCards(data("staff")), 11).status, "4명 완료");
  assert.equal(card(weeklyCards(data("staff")), 7).status, "");
});

test("숙제가 없는 주", () => {
  assert.deepEqual(weeklyCards(data("member", 5)), []);
  assert.deepEqual(weeklySummary(data("member", 5)), { value: "–", label: "내 필수 숙제" });
  assert.deepEqual(weeklySummary(data("staff", 5)), { value: "–", label: "팀 달성률" });
});
