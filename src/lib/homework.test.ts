import assert from "node:assert/strict";
import { test } from "node:test";
import {
  achievement,
  homeworkState,
  isAwaitingCoach,
  percent,
  shortTitle,
  teamAchievement,
} from "./homework.ts";
import { SAMPLE_COMMENTS, SAMPLE_HOMEWORK, SAMPLE_SUBMISSIONS, SAMPLE_USERS } from "./sample.ts";
import type { Homework, Submission } from "./types.ts";

const TODAY = "2026-12-12";
const week1 = SAMPLE_HOMEWORK.filter((h) => h.week === 1);
const hw = (id: string) => SAMPLE_HOMEWORK.find((h) => h.id === id)!;

test("다른 날에 했으면 대체, 쉬어갔으면 쉬어감", () => {
  assert.equal(homeworkState(hw("w1d1"), "u1", SAMPLE_SUBMISSIONS, TODAY).state, "swapped");
  assert.equal(homeworkState(hw("w1d1"), "u2", SAMPLE_SUBMISSIONS, TODAY).state, "done");
  assert.equal(homeworkState(hw("w1d4"), "u5", SAMPLE_SUBMISSIONS, TODAY).state, "rest");
});

test("날짜가 지난 필수 숙제만 놓친 것으로 본다", () => {
  assert.equal(homeworkState(hw("w1d4"), "u3", SAMPLE_SUBMISSIONS, TODAY).state, "missed");
  assert.equal(homeworkState(hw("w1d5"), "u1", SAMPLE_SUBMISSIONS, TODAY).state, "pending");
  assert.equal(homeworkState(hw("w1d2"), "u1", SAMPLE_SUBMISSIONS, TODAY).state, "pending");
});

test("달성률은 오늘까지의 필수 숙제로 계산한다", () => {
  // 지혜: 화(대체), 목, 금 완료. 토요일은 오늘이라 아직 넣지 않는다.
  assert.deepEqual(achievement("u1", week1, SAMPLE_SUBMISSIONS, TODAY), { done: 3, due: 3 });
  // 멤버 3: 금요일을 놓쳤다. 선택 숙제(수)와 개인 러닝은 넣지 않는다.
  assert.deepEqual(achievement("u3", week1, SAMPLE_SUBMISSIONS, TODAY), { done: 2, due: 3 });
  // 멤버 5: 쉬어간 금요일은 뺀다.
  assert.deepEqual(achievement("u5", week1, SAMPLE_SUBMISSIONS, TODAY), { done: 2, due: 2 });
  // 미리 한 숙제는 넣는다.
  assert.deepEqual(achievement("u2", week1, SAMPLE_SUBMISSIONS, TODAY), { done: 4, due: 4 });
});

test("팀 달성률은 멤버만 합친다", () => {
  const team = teamAchievement(SAMPLE_USERS, week1, SAMPLE_SUBMISSIONS, TODAY);
  assert.deepEqual(team, { done: 19, due: 20 });
  assert.equal(percent(team), 95);
  assert.equal(percent({ done: 0, due: 0 }), null);
});

test("코치 코멘트가 없으면 코멘트 대기, 쉬어감은 뺀다", () => {
  const byId = (id: string) => SAMPLE_SUBMISSIONS.find((s) => s.id === id)!;
  assert.equal(isAwaitingCoach(byId("s1"), SAMPLE_COMMENTS, SAMPLE_USERS), false);
  assert.equal(isAwaitingCoach(byId("s4"), SAMPLE_COMMENTS, SAMPLE_USERS), true);
  const rest = SAMPLE_SUBMISSIONS.find((s) => s.status === "rest")!;
  assert.equal(isAwaitingCoach(rest, SAMPLE_COMMENTS, SAMPLE_USERS), false);
  // 스탭 코멘트만 있으면 대기로 남는다.
  const staffOnly = [{ id: "x", submissionId: "s4", authorId: "staff1", body: "", createdAt: "" }];
  assert.equal(isAwaitingCoach(byId("s4"), staffOnly, SAMPLE_USERS), true);
});

test("짧은 이름", () => {
  assert.equal(shortTitle("1,600m × 6~7"), "인터벌");
  assert.equal(shortTitle("휴식 또는 8km"), "8km");
  assert.equal(shortTitle("Zone 2 15km"), "15km");
  assert.equal(shortTitle("남산 4회전 27.2km"), "27.2km");
});

test("선택·휴식 숙제는 해도 달성률이 오르지 않는다", () => {
  const optional: Homework = { ...hw("w1d2") };
  const sub: Submission = { ...SAMPLE_SUBMISSIONS[0], userId: "u9", homeworkId: optional.id };
  assert.deepEqual(achievement("u9", [optional], [sub], TODAY), { done: 0, due: 0 });
});
