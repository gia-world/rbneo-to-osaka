/**
 * Supabase를 붙이기 전까지 쓰는 예시 데이터. 실제 멤버, 숙제, 기록이 아니다.
 * 1~3주차와 대회가 있는 12주차 숙제가 등록되어 있고, 기록은 1~2주차에만 있다.
 */
import { dateOf } from "./weeks.ts";
import type { Comment, Homework, HomeworkKind, Submission, User, Week } from "./types.ts";

export const SAMPLE_USERS: readonly User[] = [
  { id: "u1", name: "지혜", role: "member", color: 2, order: 1, startWeek: 1 },
  { id: "u2", name: "멤버 2", role: "member", color: 1, order: 2, startWeek: 1 },
  { id: "u3", name: "멤버 3", role: "member", color: 3, order: 3, startWeek: 1 },
  { id: "u4", name: "멤버 4", role: "member", color: 5, order: 4, startWeek: 1 },
  { id: "u5", name: "멤버 5", role: "member", color: 6, order: 5, startWeek: 1 },
  { id: "u6", name: "멤버 6", role: "member", color: 4, order: 6, startWeek: 1 },
  { id: "coach", name: "코치", role: "coach", color: null, order: 7, startWeek: 1 },
  { id: "staff1", name: "1", role: "staff", color: null, order: 8, startWeek: 1 },
];

type Plan = [title: string, description: string, kind: HomeworkKind];

const REST: Plan = ["휴식", "", "rest"];

const PLANS: Record<number, { goal: string; days: Plan[] }> = {
  1: {
    goal: "포인트 훈련: 역치 부근의 누적 노출 시간을 확보하고, 일정한 강도를 유지하는 능력을 길러요.\n\n롱런: 남산의 경사 변화에 적응하며 장시간 유산소 운동과 안정적인 리듬을 연습해요.",
    days: [
      REST,
      [
        "1,600m × 6~7",
        "A조 5:30/km · B조 5:45/km · 회복 90~120초\nA조 400m 132초 · 1,600m 8분 48초\nB조 400m 138초 · 1,600m 9분 12초",
        "required",
      ],
      ["휴식 또는 8km", "7:00/km", "optional"],
      ["Zone 2 15km", "135~145bpm", "required"],
      ["조깅 5km", "6:10/km", "required"],
      ["남산 4회전 27.2km", "토요 훈련 · 저강도 중심", "required"],
      REST,
    ],
  },
  2: {
    goal: "포인트 훈련: 짧은 반복으로 속도 감각을 깨우고 회복을 지켜요.\n\n롱런: 거리를 조금 줄이고 일정한 리듬을 유지해요.",
    days: [
      REST,
      ["1,000m × 8", "A조 4:20/km · B조 4:35/km · 회복 90초", "required"],
      ["휴식 또는 8km", "7:00/km", "optional"],
      ["Zone 2 12km", "135~145bpm", "required"],
      ["조깅 5km", "6:10/km", "required"],
      ["남산 3회전 20.4km", "토요 훈련 · 저강도 중심", "required"],
      REST,
    ],
  },
  3: {
    goal: "포인트 훈련: 긴 반복으로 역치 페이스를 오래 유지해요.\n\n롱런: 남산 4회전으로 다시 늘려요.",
    days: [
      REST,
      ["2,000m × 4", "A조 4:45/km · B조 5:00/km · 회복 2분", "required"],
      ["휴식 또는 8km", "7:00/km", "optional"],
      ["Zone 2 15km", "135~145bpm", "required"],
      ["조깅 6km", "6:10/km", "required"],
      ["남산 4회전 27.2km", "토요 훈련 · 저강도 중심", "required"],
      REST,
    ],
  },
  12: {
    goal: "대회 주간: 몸을 가볍게 유지하고 충분히 쉬어요.",
    days: [
      REST,
      ["조깅 6km + 질주 4회", "6:10/km · 질주 100m", "required"],
      REST,
      ["조깅 5km", "6:20/km", "required"],
      REST,
      ["조깅 3km", "토요 훈련 · 아주 가볍게", "required"],
      ["오사카 마라톤", "42.195km · 오사카", "race"],
    ],
  },
};

export const SAMPLE_WEEKS: readonly Week[] = Object.entries(PLANS).map(([week, plan]) => ({
  week: Number(week),
  goal: plan.goal,
}));

export const SAMPLE_HOMEWORK: readonly Homework[] = Object.entries(PLANS).flatMap(([w, plan]) =>
  plan.days.map(([title, description, kind], day) => ({
    id: `w${w}d${day}`,
    week: Number(w),
    date: dateOf(Number(w), day),
    title,
    description,
    kind,
    edited: false,
  })),
);

/** 주차와 요일(월=0)로 숙제 id */
const hw = (week: number, day: number) => `w${week}d${day}`;

type Seed = {
  user: string;
  /** [주차, 요일]. 없으면 개인 러닝 */
  homework?: [number, number];
  /** 실제로 뛴 날 [주차, 요일]. 없으면 숙제 날과 같다. */
  ran?: [number, number];
  rpe?: number;
  memo?: string;
  distanceKm?: number;
  comments?: [author: string, body: string][];
};

const SEEDS: Seed[] = [
  // 1주차 (시안과 같은 예시)
  {
    user: "u1",
    homework: [1, 1],
    ran: [1, 2],
    rpe: 8,
    memo: "화요일 야근으로 수요일에 뛰었어요. 마지막 세트가 힘들었어요.",
    comments: [
      ["coach", "페이스 흔들림이 적어서 좋아요. 다음엔 첫 세트를 조금 더 여유 있게 시작해요."],
      ["u4", "야근하고 뛴 거 대단해요!"],
      ["u1", "네! 다음엔 첫 세트를 여유 있게 시작해 볼게요."],
    ],
  },
  {
    user: "u2",
    homework: [1, 1],
    rpe: 7,
    comments: [
      ["coach", "잘했어요. 회복 시간도 잘 지켰네요."],
      ["staff1", "끝까지 페이스 유지한 거 멋져요!"],
    ],
  },
  {
    user: "u3",
    homework: [1, 1],
    rpe: 9,
    memo: "6개 중 4개까지 했어요.",
    comments: [["coach", "시도한 것만으로 충분해요. 다음 주에 이어가요."]],
  },
  { user: "u4", homework: [1, 1], rpe: 7 },
  { user: "u5", homework: [1, 1], rpe: 8 },
  { user: "u6", homework: [1, 1], rpe: 6 },
  { user: "u3", ran: [1, 0], rpe: 3, distanceKm: 5, memo: "가볍게 5km 뛰었어요." },
  { user: "u3", homework: [1, 2], rpe: 3 },
  { user: "u5", homework: [1, 2], rpe: 4 },
  { user: "u1", homework: [1, 3], rpe: 5, memo: "후반에 심박이 조금 올랐어요." },
  { user: "u2", homework: [1, 3], rpe: 5 },
  { user: "u3", homework: [1, 3], rpe: 6 },
  { user: "u4", homework: [1, 3], rpe: 4 },
  { user: "u5", homework: [1, 3], rpe: 6 },
  { user: "u6", homework: [1, 3], rpe: 5 },
  { user: "u1", ran: [1, 3], rpe: 2, distanceKm: 3, memo: "저녁에 동네 3km 가볍게 뛰었어요." },
  {
    user: "u1",
    homework: [1, 4],
    rpe: 3,
    comments: [["coach", "좋아요. 내일 롱런 전에 푹 쉬어요."]],
  },
  { user: "u2", homework: [1, 4], rpe: 3 },
  { user: "u2", ran: [1, 4], rpe: 4, distanceKm: 3, memo: "저녁에 3km 더 뛰었어요." },
  { user: "u4", homework: [1, 4], rpe: 2 },
  { user: "u6", homework: [1, 4], rpe: 3 },
  { user: "u2", homework: [1, 5], rpe: 7 },
  { user: "u4", homework: [1, 5], rpe: 8 },
  { user: "u6", homework: [1, 5], rpe: 7 },
  // 2주차: 지혜는 목요일과 토요일 숙제를 아직 올리지 않았다.
  {
    user: "u1",
    homework: [2, 1],
    rpe: 8,
    comments: [
      ["coach", "마지막 두 개까지 일정했어요."],
      ["u1", "감사합니다!\n다음 주에도 이 페이스로 해 볼게요."],
    ],
  },
  { user: "u2", homework: [2, 1], rpe: 7 },
  { user: "u3", homework: [2, 1], ran: [2, 2], rpe: 8 },
  { user: "u4", homework: [2, 1], rpe: 7 },
  { user: "u5", homework: [2, 1], rpe: 6 },
  { user: "u6", homework: [2, 1], rpe: 7 },
  { user: "u2", homework: [2, 3], rpe: 5 },
  { user: "u3", homework: [2, 3], rpe: 5 },
  { user: "u4", homework: [2, 3], rpe: 4 },
  { user: "u6", homework: [2, 3], rpe: 5 },
  { user: "u1", homework: [2, 4], rpe: 3, memo: "몸이 가벼웠어요." },
  { user: "u2", homework: [2, 4], rpe: 3 },
  { user: "u3", homework: [2, 4], rpe: 3 },
  { user: "u5", homework: [2, 4], rpe: 4 },
  { user: "u2", homework: [2, 5], rpe: 6 },
  { user: "u3", homework: [2, 5], rpe: 7 },
  { user: "u4", homework: [2, 5], rpe: 6 },
  { user: "u5", homework: [2, 5], rpe: 6 },
  { user: "u6", homework: [2, 5], rpe: 7 },
];

/** 같은 기록의 코멘트는 1분씩 차이를 두어 달린 순서를 남긴다. */
const at = (date: string, minute = 0) => `${date}T21:${String(minute).padStart(2, "0")}:00+09:00`;

export const SAMPLE_SUBMISSIONS: readonly Submission[] = SEEDS.map((seed, i) => {
  const [week, day] = seed.ran ?? seed.homework!;
  const runDate = dateOf(week, day);
  return {
    id: `s${i + 1}`,
    userId: seed.user,
    homeworkId: seed.homework ? hw(...seed.homework) : null,
    runDate,
    distanceKm: seed.distanceKm ?? null,
    rpe: seed.rpe ?? null,
    memo: seed.memo ?? "",
    photos: [
      { kind: "record", url: "/sample/record.svg" },
      // 몇 명은 기록 캡처를 여러 장 올렸다.
      ...(i % 4 === 1 ? [{ kind: "record" as const, url: "/sample/record.svg?2" }] : []),
      // 상세 심박은 몇 명만 올렸다.
      ...(i % 3 === 0 ? [] : [{ kind: "heart" as const, url: "/sample/heart.svg" }]),
    ],
    countsAsRequired: seed.homework
      ? SAMPLE_HOMEWORK.find((h) => h.id === hw(...seed.homework!))?.kind === "required"
      : false,
    createdAt: at(runDate),
  };
});

export const SAMPLE_COMMENTS: readonly Comment[] = SEEDS.flatMap((seed, i) =>
  (seed.comments ?? []).map(([authorId, body], j) => ({
    id: `c${i + 1}-${j + 1}`,
    submissionId: `s${i + 1}`,
    authorId,
    body,
    createdAt: at(SAMPLE_SUBMISSIONS[i].runDate, j),
  })),
);

/** 코치님이 이미 읽은 답글: 1주차 숙제 상세는 열어 봤고 2주차 답글은 아직 안 읽었다. */
export const SAMPLE_SEEN_REPLIES: readonly string[] = SAMPLE_COMMENTS.filter((c) => {
  const s = SAMPLE_SUBMISSIONS.find((x) => x.id === c.submissionId);
  return s !== undefined && s.runDate < "2026-12-14";
}).map((c) => c.id);

/** 지혜가 이미 열어 본 코치 코멘트: 1주차 것만 보고 2주차 코멘트는 아직 새 코멘트다. */
export const SAMPLE_SEEN_COMMENTS: readonly string[] = SAMPLE_COMMENTS.filter((c) => {
  const s = SAMPLE_SUBMISSIONS.find((x) => x.id === c.submissionId);
  return c.authorId === "coach" && s?.userId === "u1" && s.runDate < "2026-12-14";
}).map((c) => c.id);
