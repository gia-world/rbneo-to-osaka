export type Role = "member" | "coach" | "staff";

/** 숙제 종류. 달성률은 required만 계산한다. race는 12주차 일요일 오사카 마라톤. */
export type HomeworkKind = "required" | "optional" | "rest" | "race";

export const HOMEWORK_KIND_LABEL: Record<HomeworkKind, string> = {
  required: "필수",
  optional: "선택",
  rest: "휴식",
  race: "대회",
};

/** 달력과 현황표에서 한 사람의 하루를 나타내는 상태. */
export type DotStatus = "done" | "swapped" | "personal" | "moved" | "empty";

export const DOT_STATUS_LABEL: Record<DotStatus, string> = {
  done: "숙제 완료",
  swapped: "대체 완료",
  personal: "개인 러닝",
  moved: "다른 날로 이동",
  empty: "아직 없음",
};

/** globals.css의 --color-m1 ~ m6 */
export type MemberColor = 1 | 2 | 3 | 4 | 5 | 6;

export type CommentAuthor = { role: Role; name: string };

export type User = {
  id: string;
  name: string;
  role: Role;
  /** 멤버만 색이 있다. */
  color: MemberColor | null;
  /** 현황표와 달력에서 멤버 자리 순서 */
  order: number;
  /**
   * 참여를 시작한 주차. 처음부터 함께한 사람은 1.
   * 중간에 들어온 멤버는 이 주차부터 달성률을 센다 (나간 멤버의 색과 자리는 이어받는다).
   */
  startWeek: number;
};

export type Week = { week: number; goal: string };

export type Homework = {
  id: string;
  week: number;
  date: string;
  title: string;
  /** 페이스, 회복 시간, 조별 안내. 여러 줄일 수 있다. */
  description: string;
  kind: HomeworkKind;
  edited: boolean;
  /** 필수였다가 선택이나 휴식으로 바뀌었다. 이미 인증한 멤버는 완료로 계속 센다. */
  wasRequired: boolean;
};

export type PhotoKind = "record" | "heart" | "other";

export type Photo = { kind: PhotoKind; url: string | null };

/** homeworkId가 없으면 개인 러닝. 대체와 늦은 인증은 날짜로 계산한다. */
export type Submission = {
  id: string;
  userId: string;
  homeworkId: string | null;
  /** 실제로 뛴 날짜 */
  runDate: string;
  distanceKm: number | null;
  rpe: number | null;
  memo: string;
  photos: Photo[];
  createdAt: string;
};

export type Comment = {
  id: string;
  submissionId: string;
  authorId: string;
  body: string;
  createdAt: string;
};
