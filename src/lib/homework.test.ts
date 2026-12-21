import assert from "node:assert/strict";
import { test } from "node:test";
import {
  achievement,
  homeworkState,
  isAwaitingCoach,
  isFirstTraining,
  personalTitle,
  percent,
  shortTitle,
  teamAchievement,
  withFirstTraining,
} from "./homework.ts";
import { SAMPLE_COMMENTS, SAMPLE_HOMEWORK, SAMPLE_SUBMISSIONS, SAMPLE_USERS } from "./sample.ts";
import type { Homework, Submission } from "./types.ts";
import { ACHIEVEMENT_START_WEEK, dateOf } from "./weeks.ts";

const TODAY = "2026-12-12";
const week1 = SAMPLE_HOMEWORK.filter((h) => h.week === 1);
const hw = (id: string) => SAMPLE_HOMEWORK.find((h) => h.id === id)!;

test("다른 날에 했으면 대체", () => {
  assert.equal(homeworkState(hw("w1d1"), "u1", SAMPLE_SUBMISSIONS, TODAY).state, "swapped");
  assert.equal(homeworkState(hw("w1d1"), "u2", SAMPLE_SUBMISSIONS, TODAY).state, "done");
});

test("날짜가 지난 필수 숙제만 놓친 것으로 본다", () => {
  assert.equal(homeworkState(hw("w1d4"), "u3", SAMPLE_SUBMISSIONS, TODAY).state, "missed");
  assert.equal(homeworkState(hw("w1d5"), "u1", SAMPLE_SUBMISSIONS, TODAY).state, "pending");
  assert.equal(homeworkState(hw("w1d2"), "u1", SAMPLE_SUBMISSIONS, TODAY).state, "pending");
});

test("달성률은 오늘 숙제까지 넣어서 계산한다", () => {
  // 1주차부터 센다고 보고 계산 규칙을 확인한다.
  const from1 = (userId: string) => achievement(userId, week1, SAMPLE_SUBMISSIONS, TODAY, 1);
  // 지혜: 화(대체), 목, 금 완료. 토요일은 오늘이라 아직 안 했어도 넣는다.
  assert.deepEqual(from1("u1"), { done: 3, due: 4 });
  // 멤버 3: 금요일을 놓쳤다. 선택 숙제(수)와 개인 러닝은 넣지 않는다.
  assert.deepEqual(from1("u3"), { done: 2, due: 4 });
  // 멤버 5: 부상·컨디션으로 쉰 금요일도 따로 두지 않고 안 올린 숙제와 똑같이 센다.
  assert.deepEqual(from1("u5"), { done: 2, due: 4 });
  assert.deepEqual(from1("u2"), { done: 4, due: 4 });
});

test("달성률은 기본으로 처음(1주차)부터 세고, 시작 주차를 정하면 그 주부터 센다", () => {
  assert.equal(ACHIEVEMENT_START_WEEK, 1);
  assert.equal(dateOf(3, 0), "2026-12-21");
  // 시작 주차가 3이면 1~2주차 숙제는 넣지 않는다.
  assert.deepEqual(achievement("u1", SAMPLE_HOMEWORK, SAMPLE_SUBMISSIONS, "2026-12-21", 3), {
    done: 0,
    due: 0,
  });
  // 3주차 화요일이 되면 그 숙제부터 넣는다.
  assert.deepEqual(achievement("u1", SAMPLE_HOMEWORK, SAMPLE_SUBMISSIONS, "2026-12-22", 3), {
    done: 0,
    due: 1,
  });
  // 시작 주차를 1로 바꾸면 예전 기록까지 전체로 센다. 지혜 1주차 4개 중 3개, 2주차 4개 중 2개.
  assert.deepEqual(achievement("u1", SAMPLE_HOMEWORK, SAMPLE_SUBMISSIONS, "2026-12-22", 1), {
    done: 5,
    due: 9,
  });
});

test("미리 한 다음 주 숙제는 그 숙제 날짜가 됐을 때부터 넣는다", () => {
  const early: Submission = {
    ...SAMPLE_SUBMISSIONS[0],
    id: "early",
    userId: "u9",
    homeworkId: "w2d1",
    runDate: "2026-12-12",
  };
  const week2 = SAMPLE_HOMEWORK.filter((h) => h.week === 2);
  assert.deepEqual(achievement("u9", week2, [early], "2026-12-12", 1), { done: 0, due: 0 });
  assert.deepEqual(achievement("u9", week2, [early], "2026-12-15", 1), { done: 1, due: 1 });
});

test("대회는 달성률에서 뺀다", () => {
  const week12 = SAMPLE_HOMEWORK.filter((h) => h.week === 12);
  // 화, 목, 토 필수 3개. 대회(일)는 넣지 않는다.
  assert.deepEqual(achievement("u1", week12, [], "2027-02-28"), { done: 0, due: 3 });
});

test("팀 달성률은 멤버만 합친다", () => {
  const team = teamAchievement(SAMPLE_USERS, week1, SAMPLE_SUBMISSIONS, TODAY, 1);
  assert.deepEqual(team, { done: 19, due: 24 });
  assert.equal(percent(team), 79);
  // 시작 주차가 3주차면 1주차는 세지 않는다.
  assert.deepEqual(teamAchievement(SAMPLE_USERS, week1, SAMPLE_SUBMISSIONS, TODAY, 3), {
    done: 0,
    due: 0,
  });
  assert.equal(percent({ done: 0, due: 0 }), null);
});

test("코치 코멘트가 없는 숙제 기록만 코멘트 대기, 개인 러닝은 뺀다", () => {
  const byId = (id: string) => SAMPLE_SUBMISSIONS.find((s) => s.id === id)!;
  // 숙제를 3주차로 옮겨서 본다 (2주차 숙제까지는 대기로 세지 않는다).
  const week3 = SAMPLE_HOMEWORK.map((h) => ({ ...h, week: h.week + 2 }));
  const wait = (s: Submission, comments = SAMPLE_COMMENTS, homework: readonly Homework[] = week3) =>
    isAwaitingCoach(s, comments, SAMPLE_USERS, homework);
  assert.equal(wait(byId("s1")), false);
  assert.equal(wait(byId("s4")), true);
  // 앱이 생기기 전인 1~2주차 숙제 기록은 코멘트가 없어도 대기가 아니다.
  assert.equal(wait(byId("s4"), SAMPLE_COMMENTS, SAMPLE_HOMEWORK), false);
  // 1~2주차 숙제를 3주차 이후에 대체해 올려도 숙제 주차 기준이라 대기가 아니다.
  const lateSwap = { ...byId("s4"), runDate: "2026-12-23" };
  assert.equal(wait(lateSwap, SAMPLE_COMMENTS, SAMPLE_HOMEWORK), false);
  const personal = SAMPLE_SUBMISSIONS.find((s) => s.homeworkId === null)!;
  assert.equal(wait(personal), false);
  // 스탭 코멘트만 있으면 대기로 남는다.
  const staffOnly = [{ id: "x", submissionId: "s4", authorId: "staff1", body: "", createdAt: "" }];
  assert.equal(wait(byId("s4"), staffOnly), true);
});

test("짧은 이름", () => {
  assert.equal(shortTitle("1,600m × 6~7"), "인터벌");
  assert.equal(shortTitle("휴식 또는 8km"), "8km");
  assert.equal(shortTitle("Zone 2 15km"), "15km");
  assert.equal(shortTitle("남산 4회전 27.2km"), "27.2km");
});

test("선택·휴식 숙제는 해도 달성률이 오르지 않는다", () => {
  const optional: Homework = { ...hw("w1d2"), kind: "optional" };
  const sub: Submission = {
    ...SAMPLE_SUBMISSIONS[0],
    userId: "u9",
    homeworkId: optional.id,
    countsAsRequired: false,
  };
  assert.deepEqual(achievement("u9", [optional], [sub], TODAY), { done: 0, due: 0 });
});

test("12월 6일 첫 훈련은 달성률에 필수 숙제 1개로 센다", () => {
  const first: Submission = {
    ...SAMPLE_SUBMISSIONS[0],
    id: "first",
    userId: "u1",
    homeworkId: null,
    runDate: "2026-12-06",
  };
  const withFirst = withFirstTraining([]);
  assert.deepEqual(achievement("u1", withFirst, [first], "2026-12-06"), { done: 1, due: 1 });
  // 안 한 멤버는 놓친 숙제로 센다.
  assert.deepEqual(achievement("u2", withFirst, [first], "2026-12-07"), { done: 0, due: 1 });
  // 2주차에 들어온 멤버에게는 세지 않는다.
  assert.deepEqual(achievement({ id: "u2", startWeek: 2 }, withFirst, [first], "2026-12-07"), {
    done: 0,
    due: 0,
  });
  // 목록에 더하지 않으면 (주간 숫자) 세지 않는다.
  assert.deepEqual(achievement("u1", [], [first], "2026-12-07"), { done: 0, due: 0 });
});

test("첫 훈련은 12월 6일의 개인 러닝만", () => {
  assert.equal(isFirstTraining({ homeworkId: null, runDate: "2026-12-06" }), true);
  assert.equal(isFirstTraining({ homeworkId: "w1d1", runDate: "2026-12-06" }), false);
  assert.equal(isFirstTraining({ homeworkId: null, runDate: "2026-12-07" }), false);
  assert.equal(personalTitle({ homeworkId: null, runDate: "2026-12-06" }), "첫 훈련");
  assert.equal(personalTitle({ homeworkId: null, runDate: "2026-12-08" }), "개인 러닝");
});
