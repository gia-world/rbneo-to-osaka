import assert from "node:assert/strict";
import { test } from "node:test";
import { addDays } from "./dates.ts";
import { SAMPLE_COMMENTS, SAMPLE_HOMEWORK, SAMPLE_SUBMISSIONS, SAMPLE_USERS } from "./sample.ts";
import type { Role } from "./types.ts";
import {
  memberLegend,
  otherWeeksAwaiting,
  weeklyCards,
  weeklySummary,
  type WeeklyData,
} from "./weekly.ts";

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

/** 예시 기록은 1~2주차라 코멘트 대기로 세지 않는다. 같은 기록을 2주 뒤(3~4주차)로 옮겨 본다. */
function later(role: Role, week = 3, today = "2026-12-26"): WeeklyData {
  return {
    ...data(role, week, today),
    homework: SAMPLE_HOMEWORK.map((h) => ({ ...h, week: h.week + 2, date: addDays(h.date, 14) })),
    submissions: SAMPLE_SUBMISSIONS.map((s) => ({ ...s, runDate: addDays(s.runDate, 14) })),
  };
}

const card = (cards: ReturnType<typeof weeklyCards>, dayNumber: number) =>
  cards.find((c) => c.dayNumber === dayNumber)!;

test("멤버는 내 숙제 상태를 본다", () => {
  const cards = weeklyCards(data("member"));
  assert.equal(cards.length, 7);
  assert.equal(card(cards, 8).status, "수요일에 완료");
  assert.equal(card(cards, 9).status, "");
  assert.equal(card(cards, 9).badge, "optional");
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

test("현황표는 멤버 순서대로, 놓친 숙제는 빈자리", () => {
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
  assert.deepEqual(weeklySummary(data("member")), { value: "3/4", label: "내 숙제" });
  const early = [
    ...SAMPLE_SUBMISSIONS,
    { ...SAMPLE_SUBMISSIONS[0], id: "x", homeworkId: "w3d1", runDate: "2026-12-21" },
  ];
  assert.deepEqual(weeklySummary({ ...data("member", 3, "2026-12-21"), submissions: early }), {
    value: "1/4",
    label: "내 숙제",
  });
});

test("코치 헤더는 모든 주차의 코멘트 대기, 다른 주의 대기는 따로 알려준다", () => {
  assert.deepEqual(weeklySummary(later("coach")), { value: "35", label: "코멘트 대기 (전체)" });
  assert.deepEqual(weeklySummary(later("coach", 7)), { value: "35", label: "코멘트 대기 (전체)" });
  assert.deepEqual(otherWeeksAwaiting(later("coach")), [{ week: 4, count: 18 }]);
  assert.deepEqual(otherWeeksAwaiting(later("coach", 5)), [
    { week: 3, count: 17 },
    { week: 4, count: 18 },
  ]);
  // 1~2주차 기록은 앱이 생기기 전이라 세지 않는다.
  assert.deepEqual(weeklySummary(data("coach")), { value: "0", label: "코멘트 대기 (전체)" });
  assert.deepEqual(otherWeeksAwaiting(data("coach", 3)), []);
});

test("스탭 헤더는 그 주 팀 달성률, 시작 주차 전에는 세지 않는다", () => {
  // 기본은 처음부터 센다: 1주차 팀 달성률.
  assert.deepEqual(weeklySummary(data("staff")), { value: "79%", label: "팀 달성률" });
  // 시작 주차가 3이면 1~2주차는 달성률에 넣지 않는다.
  assert.deepEqual(weeklySummary({ ...data("staff"), startWeek: 3 }), {
    value: "–",
    label: "팀 달성률",
  });
  // 3주차 화요일: 아무도 아직 올리지 않았다.
  assert.deepEqual(weeklySummary(data("staff", 3, "2026-12-22")), {
    value: "0%",
    label: "팀 달성률",
  });
});

test("멤버 색 안내는 현황표와 같은 순서로 멤버만", () => {
  assert.deepEqual(
    memberLegend(SAMPLE_USERS).map((m) => [m.name, m.color]),
    [
      ["지혜", 2],
      ["멤버 2", 1],
      ["멤버 3", 3],
      ["멤버 4", 5],
      ["멤버 5", 6],
      ["멤버 6", 4],
    ],
  );
});

test("코치 카드에는 숙제 기록의 코멘트 대기 수, 스탭 카드에는 완료 인원", () => {
  // 화요일: 6명 중 코치 코멘트가 없는 기록 3개
  assert.equal(card(weeklyCards(later("coach")), 22).status, "코멘트 대기 3");
  // 월요일 개인 러닝은 세지 않는다
  assert.equal(card(weeklyCards(later("coach")), 21).status, "");
  // 금요일: 지혜는 코치 코멘트를 받았고, 멤버 3과 멤버 5는 올리지 않았다
  assert.equal(card(weeklyCards(later("coach")), 25).status, "코멘트 대기 3");
  // 2주차까지는 대기로 표시하지 않는다.
  assert.equal(card(weeklyCards(data("coach")), 8).status, "");
  assert.equal(card(weeklyCards(data("staff")), 11).status, "4명 완료");
  assert.equal(card(weeklyCards(data("staff")), 7).status, "");
});

test("숙제가 없는 주", () => {
  assert.deepEqual(weeklyCards(data("member", 5)), []);
  assert.deepEqual(weeklySummary(data("member", 5)), { value: "–", label: "내 숙제" });
  assert.deepEqual(weeklySummary(data("staff", 5)), { value: "–", label: "팀 달성률" });
});
