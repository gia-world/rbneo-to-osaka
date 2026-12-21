import { completedOnLabel, isAwaitingCoach, members, withDistance } from "./homework.ts";
import type { Comment, CommentAuthor, Homework, Photo, Submission, User } from "./types.ts";
import { linkTo } from "./viewer.ts";
import { weekOf } from "./weeks.ts";

export type CommentView = {
  id: string;
  author: CommentAuthor;
  body: string;
  /** 자기 코멘트만 지울 수 있다 (고치기는 없다). */
  canDelete: boolean;
};

export type RecordView = {
  submission: Submission;
  user: User;
  /** "수요일에 완료" 같은 보조 글자 */
  note: string;
  /** 코치에게만: 코치 코멘트를 기다리는 기록 */
  awaiting: boolean;
  canEdit: boolean;
  /** 올린 사진만. 없는 칸은 보여주지 않는다. */
  photos: Photo[];
  comments: CommentView[];
};

export type HomeworkDetail = {
  /** 올린 기록만. 안 올린 멤버의 이름은 따로 보여주지 않는다 (위클리의 빈 동그라미로 확인). */
  records: RecordView[];
  /** 지금 보는 사람이 이 숙제를 인증할 수 있으면 뛴 날짜의 기본값 */
  certifyDate: string | null;
};

/** 코치 코멘트를 맨 위에, 나머지는 쓴 순서대로. */
export function sortComments(
  comments: readonly Comment[],
  users: readonly User[],
  viewer: User,
): CommentView[] {
  const byId = new Map(users.map((u) => [u.id, u]));
  const isCoach = (c: Comment) => byId.get(c.authorId)?.role === "coach";
  return [...comments]
    .sort(
      (a, b) => Number(isCoach(b)) - Number(isCoach(a)) || a.createdAt.localeCompare(b.createdAt),
    )
    .map((c) => {
      const author = byId.get(c.authorId);
      return {
        id: c.id,
        author: { role: author?.role ?? "member", name: author?.name ?? "알 수 없음" },
        body: c.body,
        canDelete: c.authorId === viewer.id,
      };
    });
}

/**
 * 멤버가 이 숙제를 인증할 수 있으면 뛴 날짜의 기본값을 준다.
 * 날짜가 지났거나 오늘이면 그 숙제 날, 아직 안 왔으면 오늘 (앞뒤 한 주까지만, 대회는 그날만).
 */
export function certifyDate(
  homework: Homework,
  viewer: User,
  submissions: readonly Submission[],
  today: string,
): string | null {
  if (viewer.role !== "member" || homework.kind === "rest") return null;
  if (submissions.some((s) => s.userId === viewer.id && s.homeworkId === homework.id)) return null;
  if (homework.date <= today) return homework.date;
  if (homework.kind === "race" || weekOf(homework.date) - weekOf(today) > 1) return null;
  return today;
}

export function homeworkDetail({
  homework,
  viewer,
  users,
  submissions,
  comments,
  today,
}: {
  homework: Homework;
  viewer: User;
  users: readonly User[];
  submissions: readonly Submission[];
  comments: readonly Comment[];
  today: string;
}): HomeworkDetail {
  const team = members(users);
  const order = new Map(team.map((m, i) => [m.id, i]));
  const isCoach = viewer.role === "coach";

  const records = submissions
    .filter((s) => s.homeworkId === homework.id && order.has(s.userId))
    .map((s): RecordView => {
      const awaiting = isCoach && isAwaitingCoach(s, comments, users, [homework]);
      return {
        submission: s,
        user: team[order.get(s.userId)!],
        note: withDistance(
          s.runDate !== homework.date ? completedOnLabel(homework, s.runDate) : "",
          s.distanceKm,
        ),
        awaiting,
        canEdit: viewer.role === "member" && s.userId === viewer.id,
        photos: s.photos.filter((p) => p.url),
        comments: sortComments(
          comments.filter((c) => c.submissionId === s.id),
          users,
          viewer,
        ),
      };
    })
    // 코치에게는 대기 중인 기록을 맨 위에 모은다.
    .sort(
      (a, b) =>
        Number(b.awaiting) - Number(a.awaiting) || order.get(a.user.id)! - order.get(b.user.id)!,
    );

  return {
    records,
    certifyDate: certifyDate(homework, viewer, submissions, today),
  };
}

/** 숙제 상세에서 기록 올리기로 가는 버튼. 대회는 "대회 기록 올리기". */
export function certifyLabel(homework: Homework): string {
  return homework.kind === "race" ? "대회 기록 올리기" : "기록 올리기";
}

/** "12월 8일 화요일" */
export function longDate(date: string): string {
  const [, month, day] = date.split("-").map(Number);
  const names = ["일", "월", "화", "수", "목", "금", "토"];
  return `${month}월 ${day}일 ${names[new Date(`${date}T00:00:00Z`).getUTCDay()]}요일`;
}

/** 기록 카드 목록(RecordFeed)에 넘길 모양. 내 기록이면 고치는 주소를 붙인다. */
export function feedRecord(record: RecordView, query: string) {
  const s = record.submission;
  return {
    id: s.id,
    name: record.user.name,
    color: record.user.color!,
    note: record.note,
    rpe: s.rpe,
    memo: s.memo,
    photos: record.photos,
    comments: record.comments,
    awaiting: record.awaiting,
    editHref: record.canEdit ? linkTo("/record", query, { edit: s.id }) : undefined,
  };
}

/** 숙제 상세 제목 아래 글자. 대회는 설명 대신 달성률 안내. */
export function homeworkSubtitle(homework: Homework): string {
  return homework.kind === "race"
    ? "기록과 코멘트는 남길 수 있고, 달성률에는 넣지 않아요."
    : homework.description;
}
