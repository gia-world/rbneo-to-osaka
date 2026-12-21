import assert from "node:assert/strict";
import { test } from "node:test";
import { bellLabel, coachReplies, repliesSeenBy, unreadReplyCount } from "./replies.ts";
import {
  SAMPLE_COMMENTS,
  SAMPLE_HOMEWORK,
  SAMPLE_SEEN_REPLIES,
  SAMPLE_SUBMISSIONS,
  SAMPLE_USERS,
} from "./sample.ts";
import type { Comment } from "./types.ts";

const base = {
  users: SAMPLE_USERS,
  homework: SAMPLE_HOMEWORK,
  submissions: SAMPLE_SUBMISSIONS,
};

test("답글은 코치 코멘트 뒤에 기록 주인이 단 코멘트만, 안 읽은 것을 위로", () => {
  const items = coachReplies({
    ...base,
    comments: SAMPLE_COMMENTS,
    seen: new Set(SAMPLE_SEEN_REPLIES),
  });
  // 1주차 지혜 답글(읽음)과 2주차 지혜 답글(안 읽음). 다른 멤버·스탭 코멘트는 넣지 않는다.
  assert.equal(items.length, 2);
  assert.equal(items[0].unread, true);
  assert.equal(items[0].head, "지혜 · 12/15 인터벌에 답글");
  assert.equal(items[0].text, "감사합니다!");
  assert.equal(items[1].unread, false);
  assert.equal(unreadReplyCount(items), 1);
});

test("코치 코멘트보다 먼저 단 주인 코멘트는 답글이 아니다", () => {
  const s = SAMPLE_SUBMISSIONS.find((x) => x.userId === "u4" && x.homeworkId)!;
  const comments: Comment[] = [
    {
      id: "a",
      submissionId: s.id,
      authorId: "u4",
      body: "먼저",
      createdAt: "2026-12-20T10:00:00Z",
    },
    {
      id: "b",
      submissionId: s.id,
      authorId: "coach",
      body: "좋아요",
      createdAt: "2026-12-20T11:00:00Z",
    },
    { id: "c", submissionId: s.id, authorId: "u4", body: "네!", createdAt: "2026-12-20T12:00:00Z" },
  ];
  const items = coachReplies({ ...base, comments, seen: new Set() });
  assert.deepEqual(
    items.map((i) => i.commentId),
    ["c"],
  );
});

test("코치 코멘트가 없으면 답글도 없다", () => {
  const s = SAMPLE_SUBMISSIONS[0];
  const comments: Comment[] = [
    {
      id: "a",
      submissionId: s.id,
      authorId: s.userId,
      body: "혼잣말",
      createdAt: "2026-12-20T10:00:00Z",
    },
  ];
  assert.deepEqual(coachReplies({ ...base, comments, seen: new Set() }), []);
});

test("기록을 열면 그 기록의 코멘트는 모두 읽음", () => {
  const ids = repliesSeenBy(["s1"], SAMPLE_COMMENTS);
  assert.ok(ids.length >= 3);
  assert.ok(ids.every((id) => SAMPLE_COMMENTS.find((c) => c.id === id)!.submissionId === "s1"));
});

test("종 버튼 이름", () => {
  assert.equal(bellLabel(0), "답글 알림");
  assert.equal(bellLabel(2), "답글 알림, 새 답글 2개");
});
