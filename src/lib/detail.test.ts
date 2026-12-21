import assert from "node:assert/strict";
import { test } from "node:test";
import { certifyDate, certifyLabel, homeworkDetail, longDate, sortComments } from "./detail.ts";
import { SAMPLE_COMMENTS, SAMPLE_HOMEWORK, SAMPLE_SUBMISSIONS, SAMPLE_USERS } from "./sample.ts";
import type { Comment, Role } from "./types.ts";

const hw = (id: string) => SAMPLE_HOMEWORK.find((h) => h.id === id)!;
const user = (role: Role) => SAMPLE_USERS.find((u) => u.role === role)!;
const detail = (id: string, role: Role, today = "2026-12-12") =>
  homeworkDetail({
    homework: hw(id),
    viewer: user(role),
    users: SAMPLE_USERS,
    submissions: SAMPLE_SUBMISSIONS,
    comments: SAMPLE_COMMENTS,
    today,
  });

test("멤버 순서대로 기록을 보여주고, 대체와 쉬어감을 적는다", () => {
  const { records } = detail("w1d1", "member");
  assert.deepEqual(
    records.map((r) => r.user.name),
    ["지혜", "멤버 2", "멤버 3", "멤버 4", "멤버 5", "멤버 6"],
  );
  assert.equal(records[0].note, "수요일에 완료");
  assert.equal(records[1].note, "");
  assert.equal(detail("w1d4", "member").records.find((r) => r.user.id === "u5")!.note, "쉬어감");
});

test("내 기록만 고칠 수 있다", () => {
  const { records } = detail("w1d1", "member");
  assert.deepEqual(
    records.filter((r) => r.canEdit).map((r) => r.user.id),
    ["u1"],
  );
  assert.equal(
    detail("w1d1", "coach").records.some((r) => r.canEdit),
    false,
  );
});

test("코치에게는 대기 중인 기록을 맨 위에 모은다", () => {
  const { records } = detail("w1d1", "coach");
  assert.deepEqual(
    records.map((r) => [r.user.id, r.awaiting]),
    [
      ["u4", true],
      ["u5", true],
      ["u6", true],
      ["u1", false],
      ["u2", false],
      ["u3", false],
    ],
  );
  // 멤버에게는 대기 표시를 하지 않는다
  assert.equal(
    detail("w1d1", "member").records.some((r) => r.awaiting),
    false,
  );
});

test("아직 기록이 없는 멤버, 휴식 숙제에는 두지 않는다", () => {
  assert.deepEqual(
    detail("w1d4", "member").notYet.map((u) => u.id),
    ["u3"],
  );
  assert.deepEqual(detail("w1d0", "member").notYet, []);
});

test("올린 사진만 보여준다", () => {
  const { records } = detail("w1d1", "member");
  for (const r of records) assert.ok(r.photos.every((p) => p.url));
  const rest = detail("w1d4", "member").records.find((r) => r.user.id === "u5")!;
  assert.deepEqual(rest.photos, []);
});

test("코치 코멘트를 맨 위에, 자기 코멘트만 지울 수 있다", () => {
  const comments: Comment[] = [
    { id: "a", submissionId: "s1", authorId: "u4", body: "멋져요", createdAt: "2026-12-09T22:00" },
    { id: "b", submissionId: "s1", authorId: "coach", body: "좋아요", createdAt: "2026-12-10" },
    { id: "c", submissionId: "s1", authorId: "u1", body: "고마워요", createdAt: "2026-12-11" },
  ];
  const view = sortComments(comments, SAMPLE_USERS, user("member"));
  assert.deepEqual(
    view.map((c) => [c.id, c.author.name, c.canDelete]),
    [
      ["b", "코치", false],
      ["a", "멤버 4", false],
      ["c", "지혜", true],
    ],
  );
});

test("인증하기: 지난 숙제는 그 날짜, 앞으로 할 숙제는 오늘 (다음 주까지)", () => {
  const me = user("member");
  assert.equal(certifyDate(hw("w1d5"), me, SAMPLE_SUBMISSIONS, "2026-12-12"), "2026-12-12");
  assert.equal(certifyDate(hw("w2d3"), me, SAMPLE_SUBMISSIONS, "2026-12-21"), "2026-12-17");
  assert.equal(certifyDate(hw("w2d1"), me, SAMPLE_SUBMISSIONS, "2026-12-12"), null); // 이미 했다
  assert.equal(certifyDate(hw("w2d3"), me, SAMPLE_SUBMISSIONS, "2026-12-12"), "2026-12-12");
  assert.equal(certifyDate(hw("w3d1"), me, SAMPLE_SUBMISSIONS, "2026-12-12"), null); // 두 주 뒤
  assert.equal(certifyDate(hw("w1d0"), me, SAMPLE_SUBMISSIONS, "2026-12-12"), null); // 휴식
  assert.equal(certifyDate(hw("w12d6"), me, [], "2027-02-27"), null); // 대회는 그날부터
  assert.equal(certifyDate(hw("w12d6"), me, [], "2027-02-28"), "2027-02-28");
  assert.equal(certifyDate(hw("w1d5"), user("coach"), SAMPLE_SUBMISSIONS, "2026-12-12"), null);
});

test("글자", () => {
  assert.equal(certifyLabel(hw("w1d1")), "이 숙제 인증하기");
  assert.equal(certifyLabel(hw("w1d5")), "이 훈련 인증하기");
  assert.equal(certifyLabel(hw("w12d6")), "대회 기록 올리기");
  assert.equal(longDate("2026-12-08"), "12월 8일 화요일");
  assert.equal(longDate("2027-02-28"), "2월 28일 일요일");
});
