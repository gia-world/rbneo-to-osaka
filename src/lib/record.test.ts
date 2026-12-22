import assert from "node:assert/strict";
import { test } from "node:test";
import {
  afterSaveHref,
  NOT_HOMEWORK,
  checkRecord,
  defaultHomeworkId,
  homeworkChoices,
  homeworkOption,
  isDraftChanged,
  parseDistance,
  recordDays,
  recordToast,
  RECORD_FIRST_DATE,
  formatRpe,
  rpeWord,
  swapMessage,
  type RecordDraft,
  recordedDates,
  recordFirstDate,
} from "./record.ts";
import { SAMPLE_HOMEWORK, SAMPLE_SUBMISSIONS } from "./sample.ts";

const hw = (id: string) => SAMPLE_HOMEWORK.find((h) => h.id === id)!;
const ids = (list: readonly { id: string }[]) => list.map((h) => h.id);
const choices = (runDate: string, today: string, editingId?: string) =>
  homeworkChoices({
    userId: "u1",
    runDate,
    today,
    homework: SAMPLE_HOMEWORK,
    submissions: SAMPLE_SUBMISSIONS,
    editingId,
  });

test("날짜는 고른 주의 월~일이고, 아직 오지 않은 날은 누를 수 없다", () => {
  const days = recordDays(1, "2026-12-12");
  assert.deepEqual(
    days.map((d) => `${d.dayName}${d.dayNumber}`),
    ["월7", "화8", "수9", "목10", "금11", "토12", "일13"],
  );
  assert.deepEqual(
    days.filter((d) => d.isFuture).map((d) => d.dayNumber),
    [13],
  );
});

test("기록할 수 있는 첫날은 훈련이 시작된 12월 7일", () => {
  assert.equal(RECORD_FIRST_DATE, "2026-12-07");
});

test("뛴 날짜가 속한 주의 안 한 숙제만 먼저 보여주고, 그날 숙제를 고른다", () => {
  const { thisWeek } = choices("2026-12-12", "2026-12-12");
  assert.deepEqual(ids(thisWeek), ["w1d5", "w1d2"]);
  assert.equal(defaultHomeworkId(thisWeek, "2026-12-12"), "w1d5");
  assert.deepEqual(homeworkOption(thisWeek[0], "2026-12-12"), {
    value: "w1d5",
    label: "토 · 남산 4회전 27.2km",
    note: "토요 훈련",
  });
  assert.deepEqual(homeworkOption(thisWeek[1], "2026-12-12"), {
    value: "w1d2",
    label: "수 · 8km",
    note: "선택 숙제",
  });
});

test("그날 숙제를 이미 했거나 휴식이면 '숙제 아님'이 기본", () => {
  assert.equal(
    defaultHomeworkId(choices("2026-12-10", "2026-12-12").thisWeek, "2026-12-10"),
    NOT_HOMEWORK,
  );
  assert.equal(
    defaultHomeworkId(choices("2026-12-07", "2026-12-12").thisWeek, "2026-12-07"),
    NOT_HOMEWORK,
  );
});

test("'목록에 없나요?': 지난주와 다음 주의 안 한 숙제, 1주차 앞은 없다", () => {
  const first = choices("2026-12-12", "2026-12-12");
  assert.equal(first.lastWeek, null);
  assert.deepEqual(first.nextWeek && ids(first.nextWeek.items), ["w2d2", "w2d3", "w2d5"]);

  const now = choices("2026-12-21", "2026-12-21");
  // 그날(월) 숙제는 휴식이라 빼고, 아직 날짜가 안 된 숙제는 날짜순으로 아래에
  assert.deepEqual(ids(now.thisWeek), ["w3d1", "w3d2", "w3d3", "w3d4", "w3d5"]);
  assert.equal(defaultHomeworkId(now.thisWeek, "2026-12-21"), NOT_HOMEWORK);
  assert.deepEqual(now.lastWeek && ids(now.lastWeek.items), ["w2d2", "w2d3", "w2d5"]);
  // 4주차 숙제는 아직 등록되지 않았다
  assert.deepEqual(now.nextWeek, { week: 4, items: [], registered: false });
});

test("대회는 그날 뛴 기록만 연결할 수 있다", () => {
  assert.equal(ids(choices("2027-02-27", "2027-02-28").thisWeek).includes("w12d6"), false);
  const raceDay = choices("2027-02-28", "2027-02-28").thisWeek;
  assert.equal(defaultHomeworkId(raceDay, "2027-02-28"), "w12d6");
  assert.equal(homeworkOption(raceDay[0], "2027-02-28").note, "대회");
  assert.equal(choices("2027-02-28", "2027-02-28").nextWeek, null);
});

test("수정 중인 기록의 숙제는 남은 숙제로 본다", () => {
  const editing = SAMPLE_SUBMISSIONS.find((s) => s.userId === "u1" && s.homeworkId === "w1d3")!;
  assert.equal(choices("2026-12-10", "2026-12-12", editing.id).thisWeek[0].id, "w1d3");
});

test("다른 날 숙제를 고르면 대체 안내", () => {
  assert.equal(swapMessage(hw("w1d1"), "2026-12-08"), null);
  assert.equal(
    swapMessage(hw("w1d1"), "2026-12-09"),
    "화요일 숙제를 수요일에 대체한 것으로 표시돼요.",
  );
  assert.equal(
    swapMessage(hw("w1d5"), "2026-12-11"),
    "토요일 훈련을 금요일에 대체한 것으로 표시돼요.",
  );
  assert.equal(
    swapMessage(hw("w2d3"), "2026-12-21"),
    "지난주 목요일 숙제를 이번 주 월요일에 대체한 것으로 표시돼요.",
  );
  assert.equal(
    swapMessage(hw("w2d1"), "2026-12-12"),
    "다음 주 화요일 숙제를 이번 주 토요일에 대체한 것으로 표시돼요.",
  );
});

test("다른 주 숙제는 목록에서 주를 붙인다", () => {
  assert.equal(homeworkOption(hw("w2d3"), "2026-12-12").label, "다음 주 목 · Zone 2 12km");
  assert.equal(homeworkOption(hw("w1d3"), "2026-12-15").label, "지난주 목 · Zone 2 15km");
  assert.equal(homeworkOption(hw("w1d3"), "2026-12-15", false).label, "목 · Zone 2 15km");
});

test("처음과 달라졌으면 쓰던 내용이 있다", () => {
  const initial: RecordDraft = {
    runDate: "2026-12-12",
    homeworkId: "w1d5",
    recordPhotos: [],
    heartPhotos: [],
    rpe: null,
    distance: "",
    memo: "",
  };
  assert.equal(isDraftChanged(initial, initial), false);
  assert.equal(isDraftChanged({ ...initial, memo: "  " }, initial), false);
  assert.equal(isDraftChanged({ ...initial, rpe: 5 }, initial), true);
  assert.equal(isDraftChanged({ ...initial, recordPhotos: ["blob:1"] }, initial), true);
  assert.equal(isDraftChanged({ ...initial, recordPhotos: [] }, initial), false);
});

test("RPE 설명", () => {
  assert.equal(rpeWord(null), "밀어서 골라 주세요");
  assert.equal(rpeWord(null, true), "안 골라도 돼요");
  assert.equal(rpeWord(2.5), "아주 쉬움");
  assert.equal(rpeWord(6.5), "조금 힘듦");
  assert.equal(rpeWord(7), "힘듦");
  assert.equal(rpeWord(10), "최대에 가까움");
  assert.equal(formatRpe(7), "7.0");
  assert.equal(formatRpe(7.5), "7.5");
});

test("거리는 비워도 되고, 적으면 숫자여야 한다", () => {
  assert.equal(parseDistance(""), null);
  assert.equal(parseDistance("5,5"), 5.5);
  assert.equal(parseDistance("abc"), undefined);
  assert.equal(parseDistance("0"), undefined);
});

test("올리기 전 확인: 기록 캡처, 숙제면 RPE. 심박은 묻지 않는다", () => {
  const base = {
    hasRecordPhoto: true,
    isHomework: true,
    rpe: 5,
    distanceText: "",
  };
  assert.deepEqual(checkRecord({ ...base, hasRecordPhoto: false }), {
    result: "error",
    message: "기록 캡처를 먼저 추가해 주세요.",
  });
  assert.deepEqual(checkRecord({ ...base, rpe: null }), {
    result: "error",
    message: "RPE를 골라 주세요.",
  });
  assert.deepEqual(checkRecord({ ...base, isHomework: false, rpe: null }), { result: "ok" });
  assert.equal(checkRecord({ ...base, isHomework: false, distanceText: "x" }).result, "error");
  // 숙제여도 거리를 적을 수 있고, 적었다면 숫자여야 한다.
  assert.equal(checkRecord({ ...base, isHomework: true, distanceText: "x" }).result, "error");
  assert.deepEqual(checkRecord(base), { result: "ok" });
});

test("올린 뒤 안내", () => {
  assert.equal(recordToast(hw("w1d1")), "숙제 완료! 칸을 채웠어요");
  assert.equal(recordToast(hw("w1d5")), "훈련 완료! 칸을 채웠어요");
  assert.equal(recordToast(null), "숙제 외 러닝을 기록했어요");
  assert.equal(recordToast(hw("w12d6")), "대회 기록을 올렸어요");
  assert.equal(recordToast(hw("w1d4"), true), "기록을 수정했어요");
});

test("저장한 뒤: 새 기록은 그 주 위클리, 수정은 그 기록 상세", () => {
  const w1d3 = hw("w1d3");
  assert.equal(
    afterSaveHref({ editing: false, homework: w1d3, runDate: "2026-12-21", query: "" }),
    "/week?week=1",
  );
  assert.equal(
    afterSaveHref({ editing: false, homework: null, runDate: "2026-12-21", query: "as=u2" }),
    "/week?as=u2&week=3",
  );
  assert.equal(
    afterSaveHref({ editing: true, homework: w1d3, runDate: "2026-12-10", query: "" }),
    "/week/w1d3",
  );
  assert.equal(
    afterSaveHref({ editing: true, homework: null, runDate: "2026-12-10", query: "" }),
    "/month/2026-12-10",
  );
});

test("날짜 고르기의 점: 내가 기록을 올린 날(뛴 날짜)만", () => {
  const subs = [
    { userId: "u1", runDate: "2026-12-08" },
    { userId: "u1", runDate: "2026-12-08" },
    { userId: "u1", runDate: "2026-12-10" },
    { userId: "u2", runDate: "2026-12-09" },
  ];
  assert.deepEqual([...recordedDates(subs, "u1")].sort(), ["2026-12-08", "2026-12-10"]);
  assert.equal(recordedDates(subs, "u9").size, 0);
});

test("기록 올리기 첫날: 12월 6일 첫 훈련을 아직 안 올린 1주차 멤버만 12월 6일부터", () => {
  const me = { id: "u1", startWeek: 1 };
  const first = { id: "f", userId: "u1", homeworkId: null, runDate: "2026-12-06" };
  const other = { id: "o", userId: "u2", homeworkId: null, runDate: "2026-12-06" };
  assert.equal(recordFirstDate(me, []), "2026-12-06");
  assert.equal(recordFirstDate(me, [other]), "2026-12-06");
  // 이미 올렸으면 다시 고를 수 없다
  assert.equal(recordFirstDate(me, [first]), "2026-12-07");
  // 그 기록을 고치는 중이면 자기 자신은 빼고 본다
  assert.equal(recordFirstDate(me, [first], "f"), "2026-12-06");
  // 숙제에 연결된 12월 6일 기록은 첫 훈련이 아니다
  assert.equal(recordFirstDate(me, [{ ...first, homeworkId: "w1d1" }]), "2026-12-06");
  // 나중에 들어온 멤버에게는 첫 훈련 숙제가 나가지 않았다
  assert.equal(recordFirstDate({ id: "u1", startWeek: 3 }, []), "2026-12-07");
});

test("첫 훈련을 올리면 안내", () => {
  assert.equal(recordToast(null, false, true), "첫 훈련을 기록했어요");
  assert.equal(recordToast(null, true, true), "기록을 수정했어요");
});
