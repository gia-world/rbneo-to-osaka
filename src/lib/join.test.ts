import assert from "node:assert/strict";
import { test } from "node:test";
import { closedInvite, isValidName, kakaoName } from "./join.ts";

test("이름은 한글 2~4글자, 띄어쓰기 없이", () => {
  assert.equal(isValidName("지혜"), true);
  assert.equal(isValidName("남궁지혜"), true);
  assert.equal(isValidName("김"), false);
  assert.equal(isValidName("김 지혜"), false);
  assert.equal(isValidName("Jihye"), false);
  assert.equal(isValidName("제갈공명이"), false);
});

test("카카오 이름이 규칙에 맞을 때만 미리 채운다", () => {
  assert.equal(kakaoName({ name: "지혜" }), "지혜");
  assert.equal(kakaoName({ name: "Jihye", full_name: "김지혜" }), "김지혜");
  assert.equal(kakaoName({ name: "지혜🏃" }), "");
  assert.equal(kakaoName(undefined), "");
});

test("막힌 초대 링크 안내", () => {
  assert.equal(closedInvite("full", "member").title, "멤버 자리가 다 찼어요");
  assert.equal(closedInvite("full", "coach").title, "이미 코치님이 함께하고 있어요");
  assert.equal(closedInvite("inactive", "staff").title, "초대 링크가 바뀌었어요");
});
