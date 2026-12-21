import { redirect } from "next/navigation";
import {
  needsColor,
  photoPaths,
  seenCoachComments,
  toComments,
  toHomework,
  toSettings,
  toSubmissions,
  toUsers,
  toWeeks,
  type ClassData,
} from "./class-data";
import { todayInSeoul } from "./dates";
import {
  SAMPLE_COMMENTS,
  SAMPLE_HOMEWORK,
  SAMPLE_SEEN_COMMENTS,
  SAMPLE_SUBMISSIONS,
  SAMPLE_USERS,
  SAMPLE_WEEKS,
} from "./sample";
import { READ_ONLY_FROM } from "./season";
import { createClient, getAuthUser } from "./supabase/server";
import type { User } from "./types";
import { resolveViewer } from "./viewer";
import { ACHIEVEMENT_START_WEEK } from "./weeks";

type SearchParams = Record<string, string | string[] | undefined>;

export type LoadedClass = { viewer: User; today: string; query: string; data: ClassData };

/** 사진 주소를 받아 두는 시간 (초) */
const PHOTO_URL_SECONDS = 60 * 60;

/**
 * 화면 하나에 필요한 클래스 데이터를 읽는다.
 * - 로그인했고 프로필이 있으면 DB에서 읽는다 (보이는 범위는 RLS가 정한다).
 * - 로그인했는데 프로필이 없으면 (초대 링크 없이 들어온 사람) /join 안내로 보낸다.
 * - 색을 아직 고르지 않은 멤버는 /join/color로 보낸다.
 * - 로그인 전: 개발 중에는 예시 데이터로 보여주고 (?as=, ?today=로 확인), 배포에서는 /join 안내로 보낸다.
 */
export async function loadClass(params: SearchParams): Promise<LoadedClass> {
  const user = process.env.NEXT_PUBLIC_SUPABASE_URL ? await getAuthUser() : null;

  if (!user) {
    if (process.env.NODE_ENV === "production") redirect("/join");
    return { ...resolveViewer(params, SAMPLE_USERS), data: sampleData() };
  }

  const supabase = await createClient();
  const [settings, profiles, weeks, homework, submissions, photos, comments] = await Promise.all([
    supabase.from("app_settings").select("*").single(),
    supabase.from("profiles").select("*"),
    supabase.from("weeks").select("*"),
    supabase.from("homework").select("*"),
    supabase.from("submissions").select("*"),
    supabase.from("submission_photos").select("*"),
    supabase.from("comments").select("*"),
  ]);
  const failed = [settings, profiles, weeks, homework, submissions, photos, comments].find(
    (r) => r.error,
  );
  if (failed?.error) throw new Error(`클래스 데이터를 읽지 못했어요: ${failed.error.message}`);

  const me = profiles.data!.find((p) => p.id === user.id);
  if (me && needsColor(me)) redirect("/join/color");
  const users = toUsers(profiles.data!);
  const viewer = users.find((u) => u.id === user.id);
  if (!viewer || !settings.data) redirect("/join");

  const paths = photoPaths(photos.data!);
  const urls = new Map<string, string>();
  if (paths.length) {
    const { data: signed } = await supabase.storage
      .from("photos")
      .createSignedUrls(paths, PHOTO_URL_SECONDS);
    for (const s of signed ?? []) if (s.path && s.signedUrl) urls.set(s.path, s.signedUrl);
  }

  const commentList = toComments(comments.data!);
  return {
    viewer,
    today: todayInSeoul(),
    query: "",
    data: {
      source: "db",
      settings: toSettings(settings.data),
      users,
      weeks: toWeeks(weeks.data!),
      homework: toHomework(homework.data!),
      submissions: toSubmissions(submissions.data!, photos.data!, urls),
      comments: commentList,
      seenComments: seenCoachComments(viewer.id, submissions.data!, commentList, users),
    },
  };
}

function sampleData(): ClassData {
  return {
    source: "sample",
    settings: {
      className: "MIZUNO RB-NEO",
      achievementStartWeek: ACHIEVEMENT_START_WEEK,
      readOnlyFrom: READ_ONLY_FROM ?? "9999-12-31",
    },
    users: [...SAMPLE_USERS],
    weeks: [...SAMPLE_WEEKS],
    homework: [...SAMPLE_HOMEWORK],
    submissions: [...SAMPLE_SUBMISSIONS],
    comments: [...SAMPLE_COMMENTS],
    seenComments: [...SAMPLE_SEEN_COMMENTS],
  };
}
