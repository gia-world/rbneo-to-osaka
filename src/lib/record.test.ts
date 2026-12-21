import assert from "node:assert/strict";
import { test } from "node:test";
import {
  NOT_HOMEWORK,
  checkRecord,
  defaultHomeworkId,
  homeworkOption,
  parseDistance,
  recordDays,
  recordToast,
  remainingHomework,
  rpeWord,
  swapMessage,
} from "./record.ts";
import { SAMPLE_HOMEWORK, SAMPLE_SUBMISSIONS } from "./sample.ts";

const hw = (id: string) => SAMPLE_HOMEWORK.find((h) => h.id === id)!;
const remaining = (runDate: string, today: string, editingId?: string) =>
  remainingHomework({
    userId: "u1",
    runDate,
    today,
    homework: SAMPLE_HOMEWORK,
    submissions: SAMPLE_SUBMISSIONS,
    editingId,
  });

test("날짜는 오늘이 있는 주의 월~일", () => {
  const days = recordDays("2026-12-12");
  assert.deepEqual(
    days.map((d) => `${d.dayName}${d.dayNumber}`),
    ["월7", "화8", "수9", "목10", "금11", "토12", "일13"],
  );
  assert.deepEqual(
    days.filter((d) => d.isFuture).map((d) => d.dayNumber),
    [13],
  );
});

test("그날 숙제가 남아 있으면 맨 위에 두고 고른다", () => {
  const left = remaining("2026-12-12", "2026-12-12");
  assert.deepEqual(
    left.map((h) => h.id),
    ["w1d5", "w1d2"],
  );
  assert.equal(defaultHomeworkId(left, "2026-12-12"), "w1d5");
  assert.deepEqual(homeworkOption(left[0], "2026-12-12"), {
    value: "w1d5",
    label: "토 · 남산 4회전 27.2km",
    note: "토요 훈련",
  });
  assert.deepEqual(homeworkOption(left[1], "2026-12-12"), {
    value: "w1d2",
    label: "수 · 8km",
    note: "선택 숙제",
  });
});

test("그날 숙제를 이미 했거나 휴식이면 '숙제 아님'이 기본", () => {
  const left = remaining("2026-12-10", "2026-12-12");
  assert.equal(defaultHomeworkId(left, "2026-12-10"), NOT_HOMEWORK);
  assert.equal(
    defaultHomeworkId(remaining("2026-12-07", "2026-12-12"), "2026-12-07"),
    NOT_HOMEWORK,
  );
});

test("인정 기간 안의 지난주 숙제를 함께, 아직 날짜가 안 된 숙제는 아래에 둔다", () => {
  const left = remaining("2026-12-21", "2026-12-21");
  assert.deepEqual(
    left.map((h) => h.id),
    ["w2d2", "w2d3", "w2d5", "w3d1", "w3d2", "w3d3", "w3d4", "w3d5"],
  );
  assert.equal(homeworkOption(hw("w2d3"), "2026-12-21").label, "지난주 목 · Zone 2 12km");
  assert.equal(homeworkOption(hw("w3d1"), "2026-12-21").note, undefined);
  // 1주차 숙제는 인정 기간이 지나서 넣지 않는다.
  assert.equal(
    left.some((h) => h.week === 1),
    false,
  );
});

test("수정 중인 기록의 숙제는 남은 숙제로 본다", () => {
  const editing = SAMPLE_SUBMISSIONS.find((s) => s.userId === "u1" && s.homeworkId === "w1d3")!;
  const left = remaining("2026-12-10", "2026-12-12", editing.id);
  assert.equal(left[0].id, "w1d3");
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
    "지난주 목요일 숙제를 월요일에 대체한 것으로 표시돼요.",
  );
});

test("RPE 설명", () => {
  assert.equal(rpeWord(null), "1 아주 쉬움 – 10 최대");
  assert.equal(rpeWord(2), "2 아주 쉬움");
  assert.equal(rpeWord(6), "6 조금 힘듦");
  assert.equal(rpeWord(10), "10 최대에 가까움");
});

test("거리는 비워도 되고, 적으면 숫자여야 한다", () => {
  assert.equal(parseDistance(""), null);
  assert.equal(parseDistance("5,5"), 5.5);
  assert.equal(parseDistance("abc"), undefined);
  assert.equal(parseDistance("0"), undefined);
});

test("올리기 전 확인: 기록 캡처, 숙제면 RPE, 심박은 한 번만 권한다", () => {
  const base = {
    hasRecordPhoto: true,
    hasHeartPhoto: true,
    isHomework: true,
    rpe: 5,
    distanceText: "",
    nudged: false,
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
  assert.deepEqual(checkRecord({ ...base, hasHeartPhoto: false }), { result: "nudge" });
  assert.deepEqual(checkRecord({ ...base, hasHeartPhoto: false, nudged: true }), { result: "ok" });
});

test("올린 뒤 안내", () => {
  assert.equal(recordToast(hw("w1d1"), "done"), "숙제 완료! 칸을 채웠어요");
  assert.equal(recordToast(hw("w1d5"), "done"), "훈련 완료! 칸을 채웠어요");
  assert.equal(recordToast(null, "done"), "숙제 외 러닝을 기록했어요");
  assert.equal(recordToast(hw("w1d4"), "rest"), "이번엔 쉬어가요. 달성률에서는 빠져요");
});
