import assert from "node:assert/strict";
import { test } from "node:test";
import { coachCommentsToSee, mineView, newCoachComments } from "./mine.ts";
import {
  SAMPLE_COMMENTS,
  SAMPLE_HOMEWORK,
  SAMPLE_SEEN_COMMENTS,
  SAMPLE_SUBMISSIONS,
  SAMPLE_USERS,
} from "./sample.ts";
import { weeklyCards } from "./weekly.ts";

const user = (id: string) => SAMPLE_USERS.find((u) => u.id === id)!;
const me = user("u1");
const seen = new Set(SAMPLE_SEEN_COMMENTS);
const base = {
  viewer: me,
  users: SAMPLE_USERS,
  homework: SAMPLE_HOMEWORK,
  submissions: SAMPLE_SUBMISSIONS,
  comments: SAMPLE_COMMENTS,
  today: "2026-12-21",
  seen,
};

test("새 코치 코멘트는 내 기록에 달린 안 본 코치 코멘트만", () => {
  // 예시: 1주차 코멘트는 봤고 2주차 화요일(s25) 코멘트는 아직 안 봤다.
  assert.deepEqual(
    [...newCoachComments(me, SAMPLE_SUBMISSIONS, SAMPLE_COMMENTS, SAMPLE_USERS, seen)],
    ["s25"],
  );
  assert.equal(
    newCoachComments(user("coach"), SAMPLE_SUBMISSIONS, SAMPLE_COMMENTS, SAMPLE_USERS, new Set())
      .size,
    0,
  );
  // 열어 보면 사라진다.
  const opened = coachCommentsToSee(
    me,
    ["s25", "s26"],
    SAMPLE_SUBMISSIONS,
    SAMPLE_COMMENTS,
    SAMPLE_USERS,
  );
  assert.equal(opened.length, 1);
  const after = new Set([...seen, ...opened]);
  assert.equal(
    newCoachComments(me, SAMPLE_SUBMISSIONS, SAMPLE_COMMENTS, SAMPLE_USERS, after).size,
    0,
  );
});

test("위클리 내 카드에 새 코멘트 점", () => {
  const cards = weeklyCards({ ...base, week: 2 });
  assert.deepEqual(
    cards.filter((c) => c.isNew).map((c) => c.homeworkId),
    ["w2d1"],
  );
  // 코치에게는 점이 없다.
  assert.equal(
    weeklyCards({ ...base, viewer: user("coach"), week: 2 }).some((c) => c.isNew),
    false,
  );
});

test("내 기록: 요약은 전체로, 카드는 최근 날짜부터 주차로 묶는다", () => {
  const all = mineView({ ...base, filter: "all", startWeek: 1 });
  assert.equal(all.count, "6회");
  assert.equal(all.averageRpe, "4.8");
  assert.deepEqual(
    all.groups.map((g) => g.title),
    ["WEEK 02", "WEEK 01"],
  );
  const week1 = all.groups[1].cards;
  assert.deepEqual(
    week1.map((c) => [c.submission.id, c.kind]),
    [
      ["s17", "숙제"],
      ["s10", "숙제"],
      ["s16", "3km"],
      ["s1", "화 숙제 대체"],
    ],
  );
  assert.equal(all.groups[0].cards.find((c) => c.submission.id === "s25")!.isNew, true);
  assert.notEqual(week1[3].coachComment, "");

  const personal = mineView({ ...base, filter: "personal" });
  assert.deepEqual(
    personal.groups.flatMap((g) => g.cards.map((c) => c.title)),
    ["개인 러닝"],
  );
  assert.equal(personal.count, "6회"); // 요약은 필터와 상관없다
  assert.equal(mineView({ ...base, filter: "homework" }).groups.flatMap((g) => g.cards).length, 5);
  // 시작 주차가 3주차면 아직 셀 숙제가 없다.
  assert.equal(all.rate === "–", false);
  assert.equal(mineView({ ...base, filter: "all", startWeek: 3 }).rate, "–");
});
