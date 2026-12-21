import assert from "node:assert/strict";
import { test } from "node:test";
import { SAMPLE_USERS } from "./sample.ts";
import { canDownloadPhotos, linkTo, numberParam, resolveViewer } from "./viewer.ts";

const NOW = new Date("2026-12-21T03:00:00Z");

test("기본은 첫 번째 멤버와 한국 시간 기준 오늘", () => {
  const { viewer, today, query } = resolveViewer({}, SAMPLE_USERS, NOW);
  assert.equal(viewer.id, "u1");
  assert.equal(today, "2026-12-21");
  assert.equal(query, "");
});

test("역할과 오늘을 바꿔 볼 수 있다", () => {
  const { viewer, today, query } = resolveViewer(
    { as: "coach", today: "2026-12-12" },
    SAMPLE_USERS,
    NOW,
  );
  assert.equal(viewer.role, "coach");
  assert.equal(today, "2026-12-12");
  assert.equal(query, "?as=coach&today=2026-12-12");
});

test("잘못된 값은 무시한다", () => {
  const { viewer, today, query } = resolveViewer({ as: "admin", today: "어제" }, SAMPLE_USERS, NOW);
  assert.equal(viewer.role, "member");
  assert.equal(today, "2026-12-21");
  assert.equal(query, "");
});

test("확인용 설정을 이어 붙인 주소", () => {
  assert.equal(linkTo("/week", ""), "/week");
  assert.equal(linkTo("/week", "?as=coach", { week: 2 }), "/week?as=coach&week=2");
  assert.equal(linkTo("/record", "?today=2026-12-12", { edit: null }), "/record?today=2026-12-12");
  assert.equal(numberParam("3"), 3);
  assert.equal(numberParam("x"), null);
  assert.equal(numberParam(undefined), null);
});

test("사진 다운로드는 코치만", () => {
  assert.equal(canDownloadPhotos("coach"), true);
  assert.equal(canDownloadPhotos("member"), false);
  assert.equal(canDownloadPhotos("staff"), false);
});
