import assert from "node:assert/strict";
import { test } from "node:test";
import {
  colorChoices,
  needsColor,
  photoPaths,
  seenByCoach,
  seenCoachComments,
  toComments,
  toHomework,
  toSubmissions,
  toUsers,
  weekDays,
} from "./class-data.ts";
import type { Tables } from "./supabase/database.types.ts";

const profile = (
  id: string,
  role: Tables<"profiles">["role"],
  color: number | null,
  joined: string,
  status: Tables<"profiles">["status"] = "active",
): Tables<"profiles"> => ({
  id,
  name: "지혜",
  role,
  color,
  start_week: 1,
  status,
  joined_at: joined,
  left_at: status === "left" ? joined : null,
});

test("멤버는 컬러 자리 순서(주황·하늘·초록·노랑·분홍·보라)로, 코치와 스탭은 그 뒤에 가입 순으로 선다. 빠진 멤버는 뺀다", () => {
  const users = toUsers([
    profile("s2", "staff", null, "2026-12-03"),
    profile("m2", "member", 2, "2026-12-01"),
    profile("c", "coach", null, "2026-12-02"),
    profile("m1", "member", 1, "2026-12-05"),
    profile("old", "member", 3, "2026-12-01", "left"),
  ]);
  assert.deepEqual(
    users.map((u) => [u.id, u.order, u.color]),
    [
      ["s2", 8, null],
      ["m2", 1, 2],
      ["c", 7, null],
      ["m1", 2, 1],
    ],
  );
});

const hwRow = (id: string, date: string, edited: string | null = null): Tables<"homework"> => ({
  id,
  date,
  week: 3,
  title: "조깅",
  description: "",
  kind: "required",
  edited_at: edited,
  created_at: "",
  updated_at: "",
});

test("숙제는 날짜순, edited_at이 있으면 수정됨", () => {
  const list = toHomework([
    hwRow("b", "2026-12-23", "2026-12-22T00:00:00Z"),
    hwRow("a", "2026-12-22"),
  ]);
  assert.deepEqual(
    list.map((h) => [h.id, h.edited]),
    [
      ["a", false],
      ["b", true],
    ],
  );
});

const subRow = (id: string, seen: string | null = null): Tables<"submissions"> => ({
  id,
  user_id: "m1",
  homework_id: "a",
  run_date: "2026-12-22",
  distance_km: 8.5,
  rpe: 5,
  memo: "",
  counts_as_required: true,
  coach_comment_seen_at: seen,
  coach_seen_at: null,
  created_at: "2026-12-22T12:00:00Z",
  updated_at: "",
});

const photoRow = (
  id: string,
  kind: Tables<"submission_photos">["kind"],
  position: number,
): Tables<"submission_photos"> => ({
  id,
  submission_id: "s1",
  kind,
  position,
  path: `m1/${id}.jpg`,
  thumb_path: `m1/${id}_t.jpg`,
  created_at: "",
});

test("사진은 기록 캡처, 상세 심박 순으로 칸 안 순서대로 놓고 주소를 붙인다", () => {
  const photos = [
    photoRow("h1", "heart", 1),
    photoRow("r2", "record", 2),
    photoRow("r1", "record", 1),
  ];
  const urls = new Map(photoPaths(photos).map((p) => [p, `https://x/${p}`]));
  const [s] = toSubmissions([subRow("s1")], photos, urls);
  assert.deepEqual(
    s.photos.map((p) => [p.kind, p.path, p.thumbUrl]),
    [
      ["record", "m1/r1.jpg", "https://x/m1/r1_t.jpg"],
      ["record", "m1/r2.jpg", "https://x/m1/r2_t.jpg"],
      ["heart", "m1/h1.jpg", "https://x/m1/h1_t.jpg"],
    ],
  );
  assert.equal(s.countsAsRequired, true);
  assert.equal(s.distanceKm, 8.5);
});

test("내 기록을 마지막으로 연 뒤에 달린 코치 코멘트만 새 코멘트", () => {
  const users = toUsers([profile("m1", "member", 1, "a"), profile("c", "coach", null, "b")]);
  const comments = toComments([
    {
      id: "old",
      submission_id: "s1",
      author_id: "c",
      body: "좋아요",
      created_at: "2026-12-22T13:00:00Z",
    },
    {
      id: "new",
      submission_id: "s1",
      author_id: "c",
      body: "좋아요",
      created_at: "2026-12-23T09:00:00Z",
    },
    {
      id: "mine",
      submission_id: "s1",
      author_id: "m1",
      body: "네",
      created_at: "2026-12-22T13:00:00Z",
    },
  ]);
  const rows = [subRow("s1", "2026-12-22T20:00:00Z")];
  assert.deepEqual(seenCoachComments("m1", rows, comments, users), ["old"]);
  assert.deepEqual(seenCoachComments("someone", rows, comments, users), []);
  // 코치가 그 기록을 연 시각(coach_seen_at) 전에 달린 코멘트는 코치가 읽었다.
  const opened = [{ ...subRow("s1"), coach_seen_at: "2026-12-22T20:00:00Z" }];
  assert.deepEqual(seenByCoach(opened, comments).sort(), ["mine", "old"]);
  assert.deepEqual(seenByCoach(rows, comments), []);
});

test("숙제 관리 저장: DB에 없던 숙제는 id를 비운다", () => {
  const homework = toHomework([hwRow("a", "2026-12-22")]);
  const added = { ...homework[0], id: "w3d2", date: "2026-12-23" };
  assert.deepEqual(
    weekDays(3, [...homework, added], new Set(["a"])).map((d) => [d.id, d.date]),
    [
      ["a", "2026-12-22"],
      [null, "2026-12-23"],
    ],
  );
});

test("색을 고르지 않은 멤버는 현황표에 넣지 않고, 색 고르기 화면으로 보낸다", () => {
  const rows = [
    profile("m1", "member", 1, "a"),
    profile("new", "member", null, "b"),
    profile("c", "coach", null, "c"),
    profile("old", "member", 2, "d", "left"),
  ];
  assert.deepEqual(
    toUsers(rows).map((u) => u.id),
    ["m1", "c"],
  );
  assert.equal(needsColor(rows[1]), true);
  assert.equal(needsColor(rows[2]), false);
  // 칸은 자리 순서(주황·하늘·초록·노랑·분홍·보라)로 놓인다.
  assert.deepEqual(
    colorChoices(rows, "new").map((c) => c.color),
    [2, 1, 3, 5, 6, 4],
  );
  // 빠진 멤버의 색은 다시 고를 수 있다.
  assert.deepEqual(
    colorChoices(rows, "new")
      .filter((c) => c.takenBy)
      .map((c) => [c.color, c.takenBy]),
    [[1, "지혜"]],
  );
});
