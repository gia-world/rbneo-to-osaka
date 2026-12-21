import assert from "node:assert/strict";
import { test } from "node:test";
import { SAMPLE_USERS } from "./sample.ts";
import { resolveViewer } from "./viewer.ts";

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
