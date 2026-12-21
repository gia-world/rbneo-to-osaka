import assert from "node:assert/strict";
import test from "node:test";
import { createBatcher } from "./batch.ts";

test("같은 순간에 들어온 요청은 한 번에 처리하고, 각자 자기 값을 받는다", async () => {
  const calls: string[][] = [];
  const get = createBatcher(async (keys: string[]) => {
    calls.push(keys);
    return new Map(keys.filter((k) => k !== "없음").map((k) => [k, k.toUpperCase()]));
  });
  const result = await Promise.all([get("a"), get("b"), get("a"), get("없음")]);
  assert.deepEqual(result, ["A", "B", "A", undefined]);
  assert.deepEqual(calls, [["a", "b", "없음"]]);

  await get("c");
  assert.equal(calls.length, 2);
});

test("처리에 실패하면 모은 요청이 모두 실패한다", async () => {
  const get = createBatcher<string, string>(async () => {
    throw new Error("서명 실패");
  });
  await assert.rejects(Promise.all([get("a"), get("b")]), /서명 실패/);
});
