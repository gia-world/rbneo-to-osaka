import assert from "node:assert/strict";
import { test } from "node:test";
import { errorMessage, UNKNOWN_ERROR } from "./db-errors.ts";

test("DB 오류 코드를 화면 문구로 바꾼다", () => {
  assert.equal(
    errorMessage({ message: "class_full", code: "P0001" }),
    "자리가 다 찼어요. 링크를 보내 준 분에게 알려 주세요.",
  );
  assert.equal(errorMessage("invalid_name"), "이름을 한글 2~4글자로 적어 주세요");
  assert.equal(
    errorMessage(new Error("record_photo_required")),
    "기록 캡처를 1장 이상 올려 주세요.",
  );
});

test("같은 숙제를 두 번 올리면 내 기록에서 고치라고 알려준다", () => {
  assert.match(
    errorMessage({
      code: "23505",
      message: 'duplicate key value violates unique constraint "submissions_one_per_homework"',
    }),
    /이미 올린 숙제예요/,
  );
});

test("모르는 오류는 다시 해 달라고 한다", () => {
  assert.equal(errorMessage({ message: "fetch failed" }), UNKNOWN_ERROR);
  assert.equal(errorMessage(null), UNKNOWN_ERROR);
});
