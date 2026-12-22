import {
  completedOnLabel,
  isAwaitingCoach,
  members,
  personalTitle,
  withDistance,
} from "./homework.ts";
import type {
  Comment,
  CommentAuthor,
  Homework,
  Photo,
  PhotoKind,
  Submission,
  User,
} from "./types.ts";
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

  // 그 숙제 기록과 함께, 숙제 날에 올린 개인 러닝도 보여준다.
  const records = submissions
    .filter(
      (s) =>
        order.has(s.userId) &&
        (s.homeworkId === homework.id || (s.homeworkId === null && s.runDate === homework.date)),
    )
    .map((s): RecordView => {
      const awaiting = isCoach && isAwaitingCoach(s, comments, users, [homework]);
      const label =
        s.homeworkId === null
          ? personalTitle(s)
          : s.runDate !== homework.date
            ? completedOnLabel(homework, s.runDate)
            : "";
      return {
        submission: s,
        user: team[order.get(s.userId)!],
        note: withDistance(label, s.distanceKm),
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
    // 코치에게는 대기 중인 기록을 맨 위에 모은다. 같은 멤버는 숙제 기록을 개인 러닝보다 앞에.
    .sort(
      (a, b) =>
        Number(b.awaiting) - Number(a.awaiting) ||
        order.get(a.user.id)! - order.get(b.user.id)! ||
        Number(a.submission.homeworkId === null) - Number(b.submission.homeworkId === null),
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

const PHOTO_FILE_KIND: Record<PhotoKind, string> = { record: "기록캡처", heart: "상세심박" };

/** 코치가 저장하는 사진 파일 이름: "지혜_1209_기록캡처_1.jpg" (번호는 칸 안 순서, 1부터) */
export function photoFileName(name: string, runDate: string, kind: PhotoKind, n: number): string {
  const [, month, day] = runDate.split("-");
  return `${name}_${month}${day}_${PHOTO_FILE_KIND[kind]}_${n}.jpg`;
}

/** 사진 크게 보기 위쪽: "지혜 · 12월 9일 수요일" */
export function photoViewerTitle(name: string, runDate: string): string {
  return `${name} · ${longDate(runDate)}`;
}

/** 기록 카드 목록(RecordFeed)에 넘길 모양. 내 기록이면 고치는 주소를 붙인다. */
export function feedRecord(record: RecordView, query: string) {
  const s = record.submission;
  return {
    id: s.id,
    name: record.user.name,
    color: record.user.color!,
    runDate: s.runDate,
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

/**
 * 사진 크게 보기에서 손가락을 뗀 뒤: 1이면 다음, -1이면 이전, 0이면 넘기지 않는다.
 * 40px 넘게 밀었고 세로보다 가로로 더 밀었을 때만 넘긴다 (대각선은 가로가 더 길면 넘긴다).
 */
export function swipeStep(dx: number, dy: number): -1 | 0 | 1 {
  if (Math.abs(dx) <= 40 || Math.abs(dx) <= Math.abs(dy)) return 0;
  return dx < 0 ? 1 : -1;
}
