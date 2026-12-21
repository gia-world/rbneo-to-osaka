import assert from "node:assert/strict";
import { test } from "node:test";
import { achievement, members } from "./homework.ts";
import { isInviteOpen, joinWithInvite, MEMBER_LIMIT } from "./invite.ts";
import { homeworkSubtitle } from "./detail.ts";
import { homeworkChoices, raceRecordNote } from "./record.ts";
import { weeklyCards, weeklyRateNote, weeklySummary } from "./weekly.ts";
import { SAMPLE_HOMEWORK, SAMPLE_SUBMISSIONS, SAMPLE_USERS } from "./sample.ts";
import { CLOSED_FROM, RACE_DATE, READ_ONLY_FROM, seasonMode } from "./season.ts";
import { moveDay, weekDraft } from "./homework-admin.ts";

test("멤버 초대 링크는 6명이 되면 닫힌다. 코치와 스탭 링크는 따로 열려 있다", () => {
  assert.equal(MEMBER_LIMIT, 6);
  assert.equal(isInviteOpen("member", SAMPLE_USERS), false);
  assert.equal(isInviteOpen("coach", SAMPLE_USERS), true);
  assert.equal(isInviteOpen("staff", SAMPLE_USERS), true);
  const full = joinWithInvite("member", SAMPLE_USERS, { id: "u7", name: "새 멤버" }, 5);
  assert.equal(full.ok, false);
  const staff = joinWithInvite("staff", SAMPLE_USERS, { id: "staff2", name: "2" }, 5);
  assert.equal(staff.ok && staff.user.color, null);
});

test("나간 멤버 자리에 들어오면 색과 자리를 이어받고, 들어온 주부터 센다", () => {
  const left = SAMPLE_USERS.filter((u) => u.id !== "u3");
  assert.equal(isInviteOpen("member", left), true);
  const joined = joinWithInvite("member", left, { id: "u7", name: "새 멤버" }, 5);
  assert.ok(joined.ok);
  assert.deepEqual([joined.user.color, joined.user.order, joined.user.startWeek], [3, 3, 5]);
  assert.deepEqual(
    members(joined.users).map((m) => m.id),
    ["u1", "u2", "u7", "u4", "u5", "u6"],
  );
  assert.equal(isInviteOpen("member", joined.users), false);
});

test("중간에 들어온 멤버는 들어온 주차부터 달성률을 센다", () => {
  const u2 = SAMPLE_USERS.find((u) => u.id === "u2")!;
  // 1주차부터 세면 1~2주차 숙제가 들어간다.
  const fromStart = achievement(u2, SAMPLE_HOMEWORK, SAMPLE_SUBMISSIONS, "2026-12-20", 1);
  assert.ok(fromStart.due > 0);
  // 2주차에 들어왔다면 2주차 숙제만 센다.
  const late = achievement(
    { ...u2, startWeek: 2 },
    SAMPLE_HOMEWORK,
    SAMPLE_SUBMISSIONS,
    "2026-12-20",
    1,
  );
  const week2 = achievement(
    u2,
    SAMPLE_HOMEWORK.filter((h) => h.week === 2),
    SAMPLE_SUBMISSIONS,
    "2026-12-20",
    1,
  );
  assert.deepEqual(late, week2);
});

test("대회 날: 달성률에 넣지 않고, 다른 날로 대체하거나 옮길 수 없다", () => {
  const race = SAMPLE_HOMEWORK.find((h) => h.kind === "race")!;
  assert.equal(race.date, RACE_DATE);
  const raceSub = {
    id: "r",
    userId: "u1",
    homeworkId: race.id,
    runDate: RACE_DATE,
    distanceKm: 42.195,
    rpe: 9,
    memo: "",
    photos: [],
    createdAt: "",
  };
  assert.deepEqual(achievement("u1", [race], [raceSub], "2027-03-01", 1), { done: 0, due: 0 });
  // 전날에 고르는 목록에는 대회가 없다.
  const before = homeworkChoices({
    homework: SAMPLE_HOMEWORK,
    submissions: [],
    userId: "u1",
    runDate: "2027-02-27",
    today: "2027-02-28",
  });
  assert.equal(
    [...before.thisWeek, ...(before.lastWeek?.items ?? []), ...(before.nextWeek?.items ?? [])].some(
      (h) => h.kind === "race",
    ),
    false,
  );
  // 숙제 관리에서도 대회 날은 옮길 수 없다.
  const draft = weekDraft(12, SAMPLE_HOMEWORK, [])!;
  assert.deepEqual(moveDay(draft.days, 6, 5), draft.days);
});

test("3월 4일부터 3월 말까지 보기만 되고, 4월부터 닫힌다", () => {
  assert.equal(READ_ONLY_FROM, "2027-03-04");
  assert.equal(CLOSED_FROM, "2027-04-01");
  assert.equal(seasonMode("2027-02-28"), "open");
  // 대회 기록을 늦게 올릴 수 있게 3월 3일까지는 열려 있다.
  assert.equal(seasonMode("2027-03-03"), "open");
  assert.equal(seasonMode("2027-03-04"), "readOnly");
  assert.equal(seasonMode("2027-03-31"), "readOnly");
  assert.equal(seasonMode("2027-04-01"), "closed");
});

test("대회 카드와 상세, 기록 올리기 안내", () => {
  const race = SAMPLE_HOMEWORK.find((h) => h.kind === "race")!;
  const coach = SAMPLE_USERS.find((u) => u.role === "coach")!;
  const cards = weeklyCards({
    viewer: coach,
    users: SAMPLE_USERS,
    homework: SAMPLE_HOMEWORK,
    week: 12,
    submissions: [],
    comments: [],
    today: "2027-02-28",
  });
  assert.equal(cards.find((c) => c.homeworkId === race.id)!.sub, "달성률에 넣지 않아요");
  assert.equal(homeworkSubtitle(race), "기록과 코멘트는 남길 수 있고, 달성률에는 넣지 않아요.");
  assert.equal(raceRecordNote("2027-02-28"), "대회 기록은 달성률에 넣지 않아요.");
  assert.equal(
    raceRecordNote("2027-02-27"),
    "오사카 마라톤은 2월 28일에 뛴 기록으로만 올릴 수 있어요.",
  );
});

test("스탭 위클리 1~2주차에는 언제부터 세는지 알려준다", () => {
  const staff = SAMPLE_USERS.find((u) => u.role === "staff")!;
  const data = {
    viewer: staff,
    users: SAMPLE_USERS,
    homework: SAMPLE_HOMEWORK,
    submissions: SAMPLE_SUBMISSIONS,
    comments: [],
    today: "2026-12-21",
  };
  assert.equal(
    weeklyRateNote({ ...data, week: 1 }),
    "1~2주차는 달성률에 넣지 않아요. 3주차(12월 21일)부터 세요.",
  );
  assert.equal(weeklySummary({ ...data, week: 2 }).value, "–");
  assert.equal(weeklyRateNote({ ...data, week: 3 }), null);
  assert.equal(weeklyRateNote({ ...data, week: 1, viewer: SAMPLE_USERS[0] }), null);
});
