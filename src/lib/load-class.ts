import { unstable_cache } from "next/cache";
import { redirect } from "next/navigation";
import { createBatcher } from "./batch";
import {
  needsColor,
  photoPaths,
  seenByCoach,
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
  SAMPLE_SEEN_REPLIES,
  SAMPLE_SUBMISSIONS,
  SAMPLE_USERS,
  SAMPLE_WEEKS,
} from "./sample";
import { READ_ONLY_FROM } from "./season";
import { createClient, getAuthUserId } from "./supabase/server";
import type { User } from "./types";
import { resolveViewer } from "./viewer";
import { ACHIEVEMENT_START_WEEK } from "./weeks";

type SearchParams = Record<string, string | string[] | undefined>;

export type LoadedClass = { viewer: User; today: string; query: string; data: ClassData };

/**
 * 사진 주소는 하루(한국 시간) 동안 같은 주소를 쓴다. 주소가 같아야 브라우저가 한 번 받은 사진을
 * 다시 내려받지 않는다 (올릴 때 cacheControl을 1년으로 둔다). 서명은 이틀짜리로 받아서
 * 그날 밤늦게 연 화면의 사진도 끊기지 않게 한다.
 */
const PHOTO_URL_SECONDS = 2 * 24 * 60 * 60;
const PHOTO_URL_CACHE_SECONDS = 24 * 60 * 60;

/**
 * 화면 하나에 필요한 클래스 데이터를 읽는다.
 * - 로그인했고 프로필이 있으면 DB에서 읽는다 (보이는 범위는 RLS가 정한다).
 * - 로그인했는데 프로필이 없으면 (초대 링크 없이 들어온 사람) /join 안내로 보낸다.
 * - 색을 아직 고르지 않은 멤버는 /join/color로 보낸다.
 * - 로그인 전: 개발 중에는 예시 데이터로 보여주고 (?as=, ?today=로 확인), 배포에서는 /join 안내로 보낸다.
 */
export async function loadClass(params: SearchParams): Promise<LoadedClass> {
  const userId = process.env.NEXT_PUBLIC_SUPABASE_URL ? await getAuthUserId() : null;

  if (!userId) {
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

  const me = profiles.data!.find((p) => p.id === userId);
  if (me && needsColor(me)) redirect("/join/color");
  const users = toUsers(profiles.data!);
  const viewer = users.find((u) => u.id === userId);
  if (!viewer || !settings.data) redirect("/join");

  const urls = await signPhotoUrls(supabase, photoPaths(photos.data!));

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
      seenReplies: viewer.role === "coach" ? seenByCoach(submissions.data!, commentList) : [],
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
    seenReplies: [...SAMPLE_SEEN_REPLIES],
  };
}

/**
 * 그날 처음 화면을 연 사람이 그때 있는 사진을 한 번에 서명해 하루 동안 캐시한다.
 * 그 뒤에 올라온 사진만 한 장씩 서명해 따로 캐시한다 (모아서 한 번에 보낸다).
 * 서명은 요청한 사람의 권한으로 받지만, 주소는 RLS로 그 사진을 읽을 수 있는 사람에게만 내려간다.
 */
async function signPhotoUrls(
  supabase: Awaited<ReturnType<typeof createClient>>,
  paths: readonly string[],
): Promise<Map<string, string>> {
  if (!paths.length) return new Map();
  const day = todayInSeoul();
  const options = { revalidate: PHOTO_URL_CACHE_SECONDS };

  async function signAll(batch: readonly string[]): Promise<Map<string, string>> {
    const { data } = await supabase.storage
      .from("photos")
      .createSignedUrls([...batch], PHOTO_URL_SECONDS);
    const urls = new Map<string, string>();
    for (const s of data ?? []) if (s.path && s.signedUrl) urls.set(s.path, s.signedUrl);
    return urls;
  }

  // paths는 일부러 캐시 키에 넣지 않는다: 그날 첫 화면의 사진 목록으로 하루를 쓴다.
  const daily = await unstable_cache(
    async () => Object.fromEntries(await signAll(paths)),
    ["photo-urls", day],
    options,
  )();

  const sign = createBatcher((batch: string[]) => signAll(batch));
  const later = unstable_cache(
    async (path: string) => {
      const url = await sign(path);
      // 실패한 주소는 캐시하지 않도록 던진다.
      if (!url) throw new Error(`사진 주소를 받지 못했어요: ${path}`);
      return url;
    },
    ["photo-url", day],
    options,
  );

  const urls = new Map<string, string>();
  await Promise.all(
    paths.map(async (path) => {
      const url = daily[path] ?? (await later(path).catch(() => undefined));
      if (url) urls.set(path, url);
    }),
  );
  return urls;
}
