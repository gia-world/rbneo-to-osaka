import { personalTitle, shortTitle } from "./homework.ts";
import type { Comment, Homework, MemberColor, Submission, User } from "./types.ts";

/** 코치 위클리 종 아이콘의 답글 한 줄 */
export type ReplyItem = {
  commentId: string;
  submissionId: string;
  /** 숙제 기록이면 그 숙제 상세로, 아니면 뛴 날의 먼슬리로 간다. */
  homeworkId: string | null;
  runDate: string;
  color: MemberColor | null;
  /** "지혜 · 12/23 인터벌에 답글" */
  head: string;
  /** 코멘트 첫 줄 */
  text: string;
  unread: boolean;
  createdAt: string;
};

/**
 * 코치용 답글 알림. 답글은 코치 코멘트가 달린 기록에, 그 뒤로 기록 주인(올린 멤버)이 단 코멘트만.
 * 다른 멤버나 스탭 코멘트는 넣지 않는다. seen은 코치가 이미 읽은 코멘트 id.
 * 안 읽은 것을 위로, 그 안에서는 최근 것을 위로. 코멘트 대기 수와는 따로 센다.
 */
export function coachReplies({
  users,
  homework,
  submissions,
  comments,
  seen,
}: {
  users: readonly User[];
  homework: readonly Homework[];
  submissions: readonly Submission[];
  comments: readonly Comment[];
  seen: ReadonlySet<string>;
}): ReplyItem[] {
  const coachIds = new Set(users.filter((u) => u.role === "coach").map((u) => u.id));
  const byUser = new Map(users.map((u) => [u.id, u]));
  const byHomework = new Map(homework.map((h) => [h.id, h]));

  return submissions
    .flatMap((s) => {
      const owner = byUser.get(s.userId);
      if (!owner) return [];
      const list = comments
        .filter((c) => c.submissionId === s.id)
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
      const firstCoach = list.find((c) => coachIds.has(c.authorId));
      if (!firstCoach) return [];
      const hw = s.homeworkId ? byHomework.get(s.homeworkId) : undefined;
      const what = hw ? shortTitle(hw.title) : personalTitle(s);
      const head = `${owner.name} · ${shortDate(s.runDate)} ${what}에 답글`;
      return list
        .filter((c) => c.authorId === s.userId && c.createdAt > firstCoach.createdAt)
        .map((c): ReplyItem => ({
          commentId: c.id,
          submissionId: s.id,
          homeworkId: s.homeworkId,
          runDate: s.runDate,
          color: owner.color,
          head,
          text: c.body.split("\n")[0],
          unread: !seen.has(c.id),
          createdAt: c.createdAt,
        }));
    })
    .sort((a, b) => Number(b.unread) - Number(a.unread) || b.createdAt.localeCompare(a.createdAt));
}

export function unreadReplyCount(items: readonly ReplyItem[]): number {
  return items.filter((r) => r.unread).length;
}

/** 종 버튼의 화면 읽기 이름 */
export function bellLabel(unread: number): string {
  return unread ? `답글 알림, 새 답글 ${unread}개` : "답글 알림";
}

/** "2026-12-23" → "12/23" */
function shortDate(date: string): string {
  const [, month, day] = date.split("-").map(Number);
  return `${month}/${day}`;
}

/** 코치가 열어 본 기록들의 코멘트는 모두 읽은 것으로 친다 (숙제 상세, 먼슬리 날짜). */
export function repliesSeenBy(
  submissionIds: readonly string[],
  comments: readonly Comment[],
): string[] {
  const ids = new Set(submissionIds);
  return comments.filter((c) => ids.has(c.submissionId)).map((c) => c.id);
}
