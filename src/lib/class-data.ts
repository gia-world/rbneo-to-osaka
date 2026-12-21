import type { Tables } from "./supabase/database.types.ts";
import type {
  ClassSettings,
  Comment,
  Homework,
  MemberColor,
  Photo,
  Submission,
  User,
  Week,
} from "./types.ts";
import { MEMBER_COLOR_ORDER, seatOf } from "./types.ts";

/**
 * 화면이 쓰는 클래스 데이터 한 벌. 서버에서 읽어 화면의 저장소로 넘긴다.
 * source가 sample이면 개발용 예시 데이터이고, 쓰기는 화면 안에서만 바뀐다.
 */
export type ClassData = {
  source: "db" | "sample";
  settings: ClassSettings;
  users: User[];
  weeks: Week[];
  homework: Homework[];
  submissions: Submission[];
  comments: Comment[];
  /** 로그인한 사람이 이미 본 코치 코멘트 id (새 코멘트 점) */
  seenComments: string[];
  /** 코치가 이미 읽은 코멘트 id (답글 알림). 코치가 아니면 비어 있다. */
  seenReplies: string[];
};

export function toSettings(row: Tables<"app_settings">): ClassSettings {
  return {
    className: row.class_name,
    achievementStartWeek: row.achievement_start_week,
    readOnlyFrom: row.read_only_from,
  };
}

/**
 * 멤버는 색 순서(1~6)가 자리이고, 코치와 스탭은 그 뒤에 가입 순으로 선다.
 * 빠진 멤버(left)는 DB 규칙(RLS)이 읽기에서 빼지만, 혹시 섞여 와도 여기서 한 번 더 뺀다.
 * 아직 색을 고르지 않은 멤버도 뺀다 (현황표와 달력에 자리가 없다. 색을 고르면 들어온다).
 */
export function toUsers(rows: readonly Tables<"profiles">[]): User[] {
  const active = rows.filter(
    (r) => r.status === "active" && (r.role !== "member" || r.color !== null),
  );
  const others = active
    .filter((r) => r.role !== "member")
    .sort((a, b) => a.joined_at.localeCompare(b.joined_at));
  return active.map((r) => ({
    id: r.id,
    name: r.name,
    role: r.role,
    color: r.role === "member" ? (r.color as MemberColor) : null,
    order: r.role === "member" ? seatOf(r.color as MemberColor) : 7 + others.indexOf(r),
    startWeek: r.start_week,
  }));
}

export function toWeeks(rows: readonly Tables<"weeks">[]): Week[] {
  return rows.map((r) => ({ week: r.week, goal: r.goal })).sort((a, b) => a.week - b.week);
}

export function toHomework(rows: readonly Tables<"homework">[]): Homework[] {
  return rows
    .map((r) => ({
      id: r.id,
      week: r.week,
      date: r.date,
      title: r.title,
      description: r.description,
      kind: r.kind,
      edited: r.edited_at !== null,
    }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

/** Storage 경로 → 1시간짜리 주소 */
export type SignedUrls = ReadonlyMap<string, string>;

export function toSubmissions(
  rows: readonly Tables<"submissions">[],
  photos: readonly Tables<"submission_photos">[],
  urls: SignedUrls,
): Submission[] {
  const KIND_ORDER = { record: 0, heart: 1 } as const;
  return rows.map((r) => ({
    id: r.id,
    userId: r.user_id,
    homeworkId: r.homework_id,
    runDate: r.run_date,
    distanceKm: r.distance_km === null ? null : Number(r.distance_km),
    rpe: r.rpe === null ? null : Number(r.rpe),
    memo: r.memo,
    photos: photos
      .filter((p) => p.submission_id === r.id)
      .sort((a, b) => KIND_ORDER[a.kind] - KIND_ORDER[b.kind] || a.position - b.position)
      .map((p): Photo => ({
        kind: p.kind,
        url: urls.get(p.path) ?? null,
        thumbUrl: p.thumb_path ? (urls.get(p.thumb_path) ?? null) : null,
        path: p.path,
        thumbPath: p.thumb_path,
      })),
    countsAsRequired: r.counts_as_required,
    createdAt: r.created_at,
  }));
}

export function toComments(rows: readonly Tables<"comments">[]): Comment[] {
  return rows
    .map((r) => ({
      id: r.id,
      submissionId: r.submission_id,
      authorId: r.author_id,
      body: r.body,
      createdAt: r.created_at,
    }))
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

/**
 * 이미 본 코치 코멘트: 내 기록의 coach_comment_seen_at 이전에 달린 코치 코멘트.
 * 화면은 코멘트 id로 새 코멘트 점을 계산한다 (lib/mine).
 */
export function seenCoachComments(
  viewerId: string,
  rows: readonly Pick<Tables<"submissions">, "id" | "user_id" | "coach_comment_seen_at">[],
  comments: readonly Comment[],
  users: readonly User[],
): string[] {
  const coachIds = new Set(users.filter((u) => u.role === "coach").map((u) => u.id));
  const seenAt = new Map(
    rows
      .filter((r) => r.user_id === viewerId && r.coach_comment_seen_at)
      .map((r) => [r.id, r.coach_comment_seen_at!]),
  );
  return comments
    .filter((c) => {
      const at = seenAt.get(c.submissionId);
      return at !== undefined && coachIds.has(c.authorId) && c.createdAt <= at;
    })
    .map((c) => c.id);
}

/**
 * 코치가 이미 읽은 답글: 기록의 coach_seen_at(코치가 그 기록을 마지막으로 연 시각) 이전에 달린 코멘트.
 * 화면은 코멘트 id로 안 읽은 답글을 센다 (lib/replies).
 */
export function seenByCoach(
  rows: readonly Pick<Tables<"submissions">, "id" | "coach_seen_at">[],
  comments: readonly Comment[],
): string[] {
  const seenAt = new Map(rows.filter((r) => r.coach_seen_at).map((r) => [r.id, r.coach_seen_at!]));
  return comments
    .filter((c) => {
      const at = seenAt.get(c.submissionId);
      return at !== undefined && Date.parse(c.createdAt) <= Date.parse(at);
    })
    .map((c) => c.id);
}

/** 사진 경로 목록 (원본과 썸네일). 한 번에 주소를 받아 오려고 모은다. */
export function photoPaths(photos: readonly Tables<"submission_photos">[]): string[] {
  return photos.flatMap((p) => (p.thumb_path ? [p.path, p.thumb_path] : [p.path]));
}

/** 숙제 관리 저장(save_week)에 넘길 한 주의 숙제. DB에 없던 숙제는 id를 비운다. */
export function weekDays(
  week: number,
  homework: readonly Homework[],
  existingIds: ReadonlySet<string>,
): { id: string | null; date: string; title: string; description: string; kind: string }[] {
  return homework
    .filter((h) => h.week === week)
    .map((h) => ({
      id: existingIds.has(h.id) ? h.id : null,
      date: h.date,
      title: h.title,
      description: h.description,
      kind: h.kind,
    }));
}

/** 색 고르기 화면: 멤버 색 6개와, 다른 활동 중인 멤버가 이미 고른 색이면 그 멤버 이름 */
export function colorChoices(
  rows: readonly Pick<Tables<"profiles">, "id" | "name" | "role" | "color" | "status">[],
  viewerId: string,
): ColorChoice[] {
  const owners = new Map(
    rows
      .filter((r) => r.id !== viewerId && r.role === "member" && r.status === "active")
      .map((r) => [r.color, r.name]),
  );
  return MEMBER_COLOR_ORDER.map((color) => ({
    color,
    takenBy: owners.get(color) ?? null,
  }));
}

export type ColorChoice = { color: MemberColor; takenBy: string | null };

/** 색을 아직 고르지 않은 멤버는 색 고르기 화면으로 보낸다. */
export function needsColor(row: Pick<Tables<"profiles">, "role" | "color">): boolean {
  return row.role === "member" && row.color === null;
}
