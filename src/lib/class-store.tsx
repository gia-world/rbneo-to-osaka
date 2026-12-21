"use client";

import { useRouter } from "next/navigation";
import {
  createContext,
  use,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { weekDays, type ClassData } from "./class-data";
import { toActionError } from "./db-errors";
import { compressImage, compressThumbnail } from "./image";
import { repliesSeenBy } from "./replies";
import { createClient } from "./supabase/client";
import type { Comment, Homework, Photo, PhotoKind, Submission, Week } from "./types";

/** 기록 올리기 화면의 사진 한 장. 새로 고른 사진은 file이 있고, 이미 올린 사진은 path가 있다. */
export type DraftPhoto = {
  kind: PhotoKind;
  /** 화면에 보여줄 주소 (새 사진은 blob:) */
  url: string;
  file?: File;
  path?: string;
  thumbPath?: string | null;
  thumbUrl?: string | null;
};

export type RecordInput = Pick<
  Submission,
  "homeworkId" | "runDate" | "distanceKm" | "rpe" | "memo"
> & { photos: DraftPhoto[] };

/**
 * 화면들이 함께 쓰는 클래스 데이터와 쓰기 함수.
 * - source가 db면 Supabase에 쓰고, 끝나면 서버에서 다시 읽는다 (router.refresh).
 * - source가 sample이면 (개발용, 로그인 전) 화면 안에서만 바뀌고 새로고침하면 처음으로 돌아간다.
 * 쓰기 함수는 실패하면 화면 문구를 담은 ActionError를 던진다.
 */
type Store = Omit<ClassData, "seenComments" | "seenReplies"> & {
  seenComments: ReadonlySet<string>;
  seenReplies: ReadonlySet<string>;
  /** id가 없으면 새 기록. 고쳐도 코멘트는 그대로 둔다. */
  saveRecord: (id: string | null, input: RecordInput) => Promise<void>;
  /** 사진, 메모, 코멘트가 함께 사라진다. */
  deleteSubmission: (id: string) => Promise<void>;
  addComment: (submissionId: string, body: string) => Promise<void>;
  deleteComment: (id: string) => Promise<void>;
  /** 숙제 관리에서 한 주의 숙제와 훈련 목적을 통째로 바꾼다. */
  saveWeek: (week: number, homework: readonly Homework[], weeks: readonly Week[]) => Promise<void>;
  /** 코치 코멘트를 열어 봤다 (새 코멘트 점을 지운다). */
  markSeen: (commentIds: readonly string[]) => void;
  /** 코치가 기록들을 열어 봤다 (숙제 상세, 먼슬리 날짜). 그 기록의 답글을 모두 읽음으로 바꾼다. */
  markRepliesSeen: (submissionIds: readonly string[]) => void;
};

const StoreContext = createContext<Store | null>(null);

/** 예시 데이터에서 바꾼 내용. 화면을 옮겨도 남도록 모듈에 둔다 (새로고침하면 사라진다). */
let sampleMemory: ClassData | null = null;

/**
 * 이 탭에서 읽음으로 바꾼 코멘트 id. 화면을 오갈 때 잠깐 다시 쓰는 화면(staleTimes)에도
 * 지운 점이 다시 나오지 않게 서버 데이터에 더한다 (새로고침하면 서버 값만 남는다).
 */
const seenMemory = { comments: new Set<string>(), replies: new Set<string>() };

function withSeenMemory(data: ClassData): ClassData {
  const comments = seenMemory.comments.size
    ? [...new Set([...data.seenComments, ...seenMemory.comments])]
    : data.seenComments;
  const replies = seenMemory.replies.size
    ? [...new Set([...data.seenReplies, ...seenMemory.replies])]
    : data.seenReplies;
  return { ...data, seenComments: comments, seenReplies: replies };
}

export function ClassStoreProvider({
  data,
  viewerId,
  children,
}: {
  data: ClassData;
  viewerId: string;
  children: ReactNode;
}) {
  const router = useRouter();
  const isSample = data.source === "sample";
  const [state, setState] = useState<ClassData>(
    () => (isSample && sampleMemory) || withSeenMemory(data),
  );
  // 서버에서 새로 읽은 데이터가 오면 그대로 따른다.
  const [loaded, setLoaded] = useState(data);
  if (!isSample && data !== loaded) {
    setLoaded(data);
    setState(withSeenMemory(data));
  }

  useEffect(() => {
    if (isSample) sampleMemory = state;
  }, [isSample, state]);

  const update = useCallback((change: (s: ClassData) => Partial<ClassData>) => {
    setState((s) => ({ ...s, ...change(s) }));
  }, []);

  const saveRecord = useCallback(
    async (id: string | null, input: RecordInput) => {
      if (isSample) {
        const homework = state.homework.find((h) => h.id === input.homeworkId);
        const fields = {
          homeworkId: input.homeworkId,
          runDate: input.runDate,
          distanceKm: input.distanceKm,
          rpe: input.rpe,
          memo: input.memo,
          photos: input.photos.map((p): Photo => ({ kind: p.kind, url: p.url })),
        };
        update((s) => ({
          submissions: id
            ? s.submissions.map((x) =>
                x.id === id
                  ? {
                      ...x,
                      ...fields,
                      countsAsRequired:
                        x.homeworkId === input.homeworkId
                          ? x.countsAsRequired
                          : homework?.kind === "required",
                    }
                  : x,
              )
            : [
                ...s.submissions,
                {
                  ...fields,
                  id: crypto.randomUUID(),
                  userId: viewerId,
                  countsAsRequired: homework?.kind === "required",
                  createdAt: new Date().toISOString(),
                },
              ],
        }));
        return;
      }

      const supabase = createClient();
      const uploaded: string[] = [];
      try {
        const photos = [];
        for (const photo of input.photos) {
          if (photo.path) {
            photos.push({
              kind: photo.kind,
              path: photo.path,
              thumb_path: photo.thumbPath ?? null,
            });
            continue;
          }
          const name = `${viewerId}/${crypto.randomUUID()}`;
          const [full, thumb] = await Promise.all([
            compressImage(photo.file!),
            compressThumbnail(photo.file!),
          ]);
          for (const [path, blob] of [
            [`${name}.jpg`, full],
            [`${name}_t.jpg`, thumb],
          ] as const) {
            const { error } = await supabase.storage.from("photos").upload(path, blob, {
              contentType: blob.type || "image/jpeg",
              // 파일 이름이 매번 새로 생기므로 길게 캐시해도 안전하다.
              cacheControl: "31536000",
            });
            if (error) throw error;
            uploaded.push(path);
          }
          photos.push({ kind: photo.kind, path: `${name}.jpg`, thumb_path: `${name}_t.jpg` });
        }

        const { data: saved, error } = await supabase.rpc("save_submission", {
          p_id: id,
          p_homework_id: input.homeworkId,
          p_run_date: input.runDate,
          p_distance_km: input.distanceKm,
          p_rpe: input.rpe,
          p_memo: input.memo,
          p_photos: photos,
        });
        if (error) throw error;
        const removed = saved?.[0]?.removed_paths ?? [];
        if (removed.length) await supabase.storage.from("photos").remove(removed);
      } catch (error) {
        // 저장하지 못했으면 방금 올린 파일도 지운다.
        if (uploaded.length) await supabase.storage.from("photos").remove(uploaded);
        throw toActionError(error);
      }
      router.refresh();
    },
    [isSample, state.homework, update, viewerId, router],
  );

  const deleteSubmission = useCallback(
    async (id: string) => {
      if (isSample) {
        update((s) => ({
          submissions: s.submissions.filter((x) => x.id !== id),
          comments: s.comments.filter((c) => c.submissionId !== id),
        }));
        return;
      }
      const supabase = createClient();
      const { data: paths, error } = await supabase.rpc("delete_submission", { p_id: id });
      if (error) throw toActionError(error);
      if (paths?.length) await supabase.storage.from("photos").remove(paths);
      router.refresh();
    },
    [isSample, update, router],
  );

  const addComment = useCallback(
    async (submissionId: string, body: string) => {
      if (isSample) {
        const comment: Comment = {
          id: crypto.randomUUID(),
          submissionId,
          authorId: viewerId,
          body,
          createdAt: new Date().toISOString(),
        };
        update((s) => ({ comments: [...s.comments, comment] }));
        return;
      }
      const { error } = await createClient()
        .from("comments")
        .insert({ submission_id: submissionId, body });
      if (error) throw toActionError(error);
      router.refresh();
    },
    [isSample, update, viewerId, router],
  );

  const deleteComment = useCallback(
    async (id: string) => {
      if (isSample) {
        update((s) => ({ comments: s.comments.filter((c) => c.id !== id) }));
        return;
      }
      const { error } = await createClient().from("comments").delete().eq("id", id);
      if (error) throw toActionError(error);
      router.refresh();
    },
    [isSample, update, router],
  );

  const saveWeek = useCallback(
    async (week: number, homework: readonly Homework[], weeks: readonly Week[]) => {
      if (isSample) {
        update(() => ({ homework: [...homework], weeks: [...weeks] }));
        return;
      }
      const existing = new Set(state.homework.map((h) => h.id));
      const { error } = await createClient().rpc("save_week", {
        p_week: week,
        p_goal: weeks.find((w) => w.week === week)?.goal ?? "",
        p_days: weekDays(week, homework, existing),
      });
      if (error) throw toActionError(error);
      router.refresh();
    },
    [isSample, state.homework, update, router],
  );

  const markSeen = useCallback(
    (ids: readonly string[]) => {
      const fresh = ids.filter((id) => !state.seenComments.includes(id));
      if (!fresh.length) return;
      for (const id of fresh) seenMemory.comments.add(id);
      update((s) => ({ seenComments: [...s.seenComments, ...fresh] }));
      if (isSample) return;
      const submissionIds = new Set(
        state.comments.filter((c) => fresh.includes(c.id)).map((c) => c.submissionId),
      );
      const supabase = createClient();
      // 점을 지우는 것뿐이라 실패해도 화면을 막지 않는다. 다음에 열면 다시 지운다.
      for (const id of submissionIds) {
        void supabase.rpc("mark_coach_comments_seen", { p_submission_id: id });
      }
    },
    [isSample, state.seenComments, state.comments, update],
  );

  const markRepliesSeen = useCallback(
    (submissionIds: readonly string[]) => {
      const ids = repliesSeenBy(submissionIds, state.comments);
      const fresh = ids.filter((id) => !state.seenReplies.includes(id));
      if (!fresh.length) return;
      for (const id of fresh) seenMemory.replies.add(id);
      update((s) => ({ seenReplies: [...s.seenReplies, ...fresh] }));
      if (isSample) return;
      const unseen = [
        ...new Set(state.comments.filter((c) => fresh.includes(c.id)).map((c) => c.submissionId)),
      ];
      // 읽음 표시뿐이라 실패해도 화면을 막지 않는다. 다음에 열면 다시 표시한다.
      void createClient().rpc("mark_seen_by_coach", { p_submission_ids: unseen });
    },
    [isSample, state.seenReplies, state.comments, update],
  );

  const seenComments = useMemo(() => new Set(state.seenComments), [state.seenComments]);
  const seenReplies = useMemo(() => new Set(state.seenReplies), [state.seenReplies]);

  const store = useMemo<Store>(
    () => ({
      ...state,
      seenComments,
      seenReplies,
      saveRecord,
      deleteSubmission,
      addComment,
      deleteComment,
      saveWeek,
      markSeen,
      markRepliesSeen,
    }),
    [
      state,
      seenComments,
      seenReplies,
      saveRecord,
      deleteSubmission,
      addComment,
      deleteComment,
      saveWeek,
      markSeen,
      markRepliesSeen,
    ],
  );

  return <StoreContext value={store}>{children}</StoreContext>;
}

export function useClassStore(): Store {
  const store = use(StoreContext);
  if (!store) throw new Error("ClassStoreProvider 안에서만 쓸 수 있어요");
  return store;
}
