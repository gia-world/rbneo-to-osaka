import assert from "node:assert/strict";
import { achievement, percent, withFirstTraining } from "./homework.ts";
import { test } from "node:test";
import { MEMBER_COLOR_ORDER } from "./types.ts";
import {
  canOpenDay,
  dayHeading,
  dayMark,
  dayRecords,
  defaultMonth,
  markText,
  monthAchievement,
  monthView,
  MONTHS,
  movedText,
  personalRuns,
  runLabel,
} from "./monthly.ts";
import { SAMPLE_COMMENTS, SAMPLE_HOMEWORK, SAMPLE_SUBMISSIONS, SAMPLE_USERS } from "./sample.ts";

const H = SAMPLE_HOMEWORK;
const S = SAMPLE_SUBMISSIONS;
const sub = (id: string) => S.find((s) => s.id === id)!;
const hw = (id: string) => H.find((h) => h.id === id)!;
const mark = (userId: string, date: string) => dayMark(userId, date, H, S);

test("먼슬리는 12월부터 대회가 있는 2월까지", () => {
  assert.deepEqual(MONTHS, ["2026-12", "2027-01", "2027-02"]);
  assert.equal(defaultMonth("2026-11-30"), "2026-12");
  assert.equal(defaultMonth("2027-01-15"), "2027-01");
  assert.equal(defaultMonth("2027-03-10"), "2027-02");
});

test("달력은 뛴 날짜 기준으로 표시한다", () => {
  // 지혜는 화요일 숙제를 수요일에 했다.
  assert.equal(mark("u1", "2026-12-08").status, "moved");
  assert.equal(mark("u1", "2026-12-09").status, "swapped");
  assert.equal(mark("u2", "2026-12-08").status, "done");
  // 숙제와 개인 러닝을 같은 날 했으면 +
  assert.deepEqual(
    [mark("u1", "2026-12-10").status, mark("u1", "2026-12-10").withPersonal],
    ["done", true],
  );
  assert.equal(mark("u3", "2026-12-07").status, "personal");
  assert.equal(mark("u1", "2026-12-07").status, "empty");
});

test("개인 보기의 칸 글자", () => {
  assert.deepEqual(markText(mark("u1", "2026-12-08")), { main: "→ 수", sub: "" });
  assert.deepEqual(markText(mark("u1", "2026-12-09")), { main: "인터벌", sub: "화 숙제" });
  assert.deepEqual(markText(mark("u1", "2026-12-10")), {
    main: shortOf("w1d3"),
    sub: "+ 개인",
  });
  assert.deepEqual(markText(mark("u3", "2026-12-07")), { main: "개인", sub: "RPE 3.0" });
  assert.deepEqual(markText(mark("u2", "2026-12-12")), { main: shortOf("w1d5"), sub: "RPE 7.0" });
  assert.equal(markText(mark("u1", "2026-12-07")), null);
});

function shortOf(id: string) {
  const t = hw(id).title;
  return /\d\s*[×x]\s*\d|m\s*[×x]/.test(t) ? "인터벌" : (t.match(/[\d.]+km/)?.[0] ?? t.slice(0, 3));
}

test("그 달 달성률은 그 달 숙제만 센다", () => {
  // 12월은 12/6 첫 훈련(예시 데이터에는 기록이 없다) + 1주차 필수 숙제 4개 중 3개.
  const dec = monthAchievement("u1", "2026-12", H, S, "2026-12-12", 1);
  assert.deepEqual(dec, { done: 3, due: 5 });
  // 오늘 이후 날짜의 숙제는 아직 나가지 않았으니 세지 않는다.
  assert.deepEqual(monthAchievement("u1", "2027-01", H, S, "2026-12-12", 1), { done: 0, due: 0 });
  assert.ok(monthAchievement("u1", "2026-12", H, S, "2026-12-08", 1).due < dec.due);
  // 시작 주차가 3주차면 그 전 숙제와 첫 훈련은 넣지 않는다.
  assert.deepEqual(monthAchievement("u1", "2026-12", H, S, "2026-12-12", 3), { done: 0, due: 0 });
});

test("개인 러닝 횟수", () => {
  assert.equal(personalRuns("2026-12", S, SAMPLE_USERS), 3);
  assert.equal(personalRuns("2026-12", S, SAMPLE_USERS, "u1"), 1);
  assert.equal(personalRuns("2027-01", S, SAMPLE_USERS), 0);
  // 12월 6일 첫 훈련 기록은 개인 러닝 횟수에 넣지 않는다.
  const first = { ...sub("s7"), userId: "u1", runDate: "2026-12-06" };
  assert.equal(personalRuns("2026-12", [...S, first], SAMPLE_USERS, "u1"), 1);
});

test("숙제나 기록이 있는 날만 열린다", () => {
  assert.equal(canOpenDay("2026-12-08", H, S), true);
  assert.equal(canOpenDay("2026-12-01", H, S), false);
});

test("기록 이름과 이동 안내", () => {
  assert.equal(runLabel(sub("s1"), hw("w1d1")), "화 숙제 대체");
  assert.equal(runLabel(sub("s2"), hw("w1d1")), "숙제");
  assert.equal(runLabel(sub("s22"), hw("w1d5")), "토요 훈련");
  assert.equal(runLabel(sub("s7"), undefined), "개인 러닝 · 5km");
  assert.equal(runLabel({ ...sub("s2"), distanceKm: 8 }, hw("w1d1")), "숙제 · 8km");
  assert.equal(
    runLabel({ ...sub("s1"), runDate: "2026-12-14" }, hw("w1d1")),
    "지난주 화 숙제 대체",
  );
  assert.equal(movedText(sub("s1"), hw("w1d1")), "수요일에 완료했어요");
  assert.equal(
    movedText({ ...sub("s1"), runDate: "2026-12-14" }, hw("w1d1")),
    "다음 주 월요일에 완료했어요",
  );
});

test("날짜를 누르면 그날 뛴 기록과 다른 날로 옮긴 기록이 함께 나온다", () => {
  const viewer = SAMPLE_USERS.find((u) => u.id === "u1")!;
  const base = {
    viewer,
    users: SAMPLE_USERS,
    homework: H,
    submissions: S,
    comments: SAMPLE_COMMENTS,
  };
  const all = dayRecords({ ...base, date: "2026-12-08", who: null });
  assert.equal(all.homework?.id, "w1d1");
  assert.deepEqual(
    all.records.map((r) => [r.user.id, r.moved]),
    [
      ["u1", true],
      ["u2", false],
      ["u3", false],
      ["u4", false],
      ["u5", false],
      ["u6", false],
    ],
  );
  assert.equal(all.records[0].canEdit, false);

  const one = dayRecords({ ...base, date: "2026-12-10", who: "u1" });
  assert.deepEqual(
    one.records.map((r) => [r.submission.id, r.note, r.canEdit]),
    [
      ["s10", "숙제", true],
      ["s16", "개인 러닝 · 3km", true],
    ],
  );
  // 이날 다른 멤버 기록 5개
  assert.equal(one.others, 5);
});

test("한 달 화면: 개인 보기는 그 멤버만 세고, 대회 칸을 표시한다", () => {
  const base = {
    users: SAMPLE_USERS,
    homework: H,
    submissions: S,
    today: "2026-12-12",
    startWeek: 1,
  };
  const all = monthView({ ...base, month: "2026-12", who: null });
  assert.equal(all.cells.length % 7, 0);
  assert.equal(all.cells[0], null); // 12월 1일은 화요일
  assert.equal(all.personalRuns, 3);
  assert.equal(all.members.length, 6);
  const nine = all.cells.find((c) => c?.date === "2026-12-09")!;
  assert.match(nine.label, /^12월 9일, 지혜 대체 완료/);
  assert.equal(nine.text, null);

  const one = monthView({ ...base, month: "2026-12", who: "u1" });
  // 12/6 첫 훈련(예시에는 기록 없음) + 1주차 필수 4개 중 3개 = 3/5
  assert.equal(one.rate, 60);
  // 먼슬리 달성률은 달성률 시작 주차(3주차) 설정과 상관없이 그 달 숙제 전체로 센다.
  assert.equal(monthView({ ...base, month: "2026-12", who: "u1", startWeek: 3 }).rate, 60);
  assert.equal(one.personalRuns, 1);
  assert.deepEqual(one.cells.find((c) => c?.date === "2026-12-08")!.text, {
    main: "→ 수",
    sub: "",
  });

  // 막대는 멤버 자리 순서(컬러 순서), 달력 칸 안 동그라미 순서와 같다.
  assert.deepEqual(
    all.members.map((m) => m.user.color),
    MEMBER_COLOR_ORDER,
  );
  assert.equal(all.cumulativeRate, null);

  // 개인 보기는 그 달 달성률 아래에 전체 누적 달성률도 준다.
  const janOne = monthView({ ...base, today: "2027-01-10", month: "2027-01", who: "u1" });
  const u1 = SAMPLE_USERS.find((u) => u.id === "u1")!;
  // 누적에는 12/6 첫 훈련도 들어간다.
  assert.equal(
    janOne.cumulativeRate,
    percent(achievement(u1, withFirstTraining(H), S, "2027-01-10", 1)),
  );
  // 예시 데이터는 1월 숙제가 없어서 그 달 달성률은 없지만, 12월까지의 누적은 보인다.
  assert.equal(janOne.rate, null);
  assert.equal(janOne.cumulativeRate, 38);

  const feb = monthView({ ...base, month: "2027-02", who: null });
  assert.equal(feb.rate, null);
  assert.equal(feb.cells.find((c) => c?.date === "2027-02-28")!.isRace, true);
});

test("날짜 화면 제목 아래 글자", () => {
  assert.equal(dayHeading(undefined), "숙제: 없음");
  assert.equal(dayHeading(hw("w1d1")), `숙제: ${hw("w1d1").title}`);
  assert.equal(dayHeading(hw("w1d5")), `토요 훈련: ${hw("w1d5").title}`);
  assert.match(dayHeading(H.find((h) => h.kind === "race")), /^대회: /);
});

test('12월 6일 개인 러닝은 "첫 훈련"으로 보인다', () => {
  const first = { ...sub("s7"), runDate: "2026-12-06", distanceKm: null };
  assert.equal(runLabel(first, undefined), "첫 훈련");
  assert.equal(
    markText({ status: "personal", withPersonal: false, submission: first })?.main,
    "첫 훈련",
  );
  // 먼슬리에서는 숙제 완료로 보인다 (달성률과 개인 러닝 횟수에는 넣지 않는다).
  const firstMark = dayMark(first.userId, "2026-12-06", H, [first]);
  assert.equal(firstMark.status, "done");
  assert.equal(markText(firstMark)?.main, "첫 훈련");
  assert.equal(dayHeading(undefined, "2026-12-06"), "숙제: 첫 훈련");
  assert.equal(dayHeading(undefined, "2026-12-05"), "숙제: 없음");
  // 다른 날 개인 러닝은 그대로
  assert.equal(runLabel({ ...first, runDate: "2026-12-07" }, undefined), "개인 러닝");
});
