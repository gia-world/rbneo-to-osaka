import assert from "node:assert/strict";
import { test } from "node:test";
import { closedInvite, inviteIntro, isValidName, kakaoName } from "./join.ts";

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
  assert.equal(closedInvite("full", "coach").title, "이미 코치님이 가입한 링크예요");
  assert.match(closedInvite("full", "coach").body, /^코치 링크는 한 번만 쓸 수 있어요/);
  assert.equal(closedInvite("inactive", "staff").title, "이 초대 링크는 더 이상 쓸 수 없어요");
});

test("초대 첫 화면 문구는 역할에 맞게: 멤버는 인증, 코치·스탭은 코멘트", () => {
  assert.equal(
    inviteIntro("member"),
    "멤버로 초대받았어요. 오사카 마라톤까지 함께 훈련과 숙제를 확인하고 인증해요.",
  );
  assert.equal(
    inviteIntro("coach"),
    "코치로 초대받았어요. 오사카 마라톤까지 함께 훈련과 숙제를 확인하고 코멘트를 남겨요.",
  );
  assert.match(inviteIntro("staff"), /^스탭으로 초대받았어요.*코멘트를 남겨요\.$/);
});
