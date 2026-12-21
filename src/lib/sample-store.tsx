"use client";

import { createContext, use, useCallback, useMemo, useState, type ReactNode } from "react";
import {
  SAMPLE_COMMENTS,
  SAMPLE_HOMEWORK,
  SAMPLE_SEEN_COMMENTS,
  SAMPLE_SUBMISSIONS,
  SAMPLE_USERS,
  SAMPLE_WEEKS,
} from "./sample";
import type { Comment, Homework, Submission, User, Week } from "./types";

/**
 * 예시 데이터를 화면 사이에서 함께 쓰는 저장소. 새로고침하면 처음으로 돌아간다.
 * Supabase를 붙이면 이 파일을 실제 데이터 읽기·쓰기로 바꾼다.
 */
type Store = {
  users: readonly User[];
  weeks: readonly Week[];
  homework: readonly Homework[];
  submissions: readonly Submission[];
  comments: readonly Comment[];
  /** 같은 숙제를 다시 올리면 앞의 기록을 바꾼다. */
  saveSubmission: (submission: Omit<Submission, "id" | "createdAt">) => void;
  /** 고쳐도 코멘트는 그대로 둔다. */
  updateSubmission: (id: string, changes: Omit<Submission, "id" | "createdAt" | "userId">) => void;
  /** 사진, 메모, 코멘트가 함께 사라진다. */
  deleteSubmission: (id: string) => void;
  addComment: (submissionId: string, authorId: string, body: string) => void;
  deleteComment: (id: string) => void;
  /** 숙제 관리에서 한 주의 숙제와 훈련 목적을 통째로 바꾼다. */
  saveWeek: (homework: readonly Homework[], weeks: readonly Week[]) => void;
  /** 열어 본 코치 코멘트 id (새 코멘트 점) */
  seenComments: ReadonlySet<string>;
  markSeen: (commentIds: readonly string[]) => void;
  /** 다른 화면으로 넘어간 뒤 보여줄 안내 */
  flash: string | null;
  setFlash: (message: string | null) => void;
};

const StoreContext = createContext<Store | null>(null);

export function SampleStoreProvider({ children }: { children: ReactNode }) {
  const [homework, setHomework] = useState<readonly Homework[]>(SAMPLE_HOMEWORK);
  const [weeks, setWeeks] = useState<readonly Week[]>(SAMPLE_WEEKS);
  const [submissions, setSubmissions] = useState<readonly Submission[]>(SAMPLE_SUBMISSIONS);
  const [comments, setComments] = useState<readonly Comment[]>(SAMPLE_COMMENTS);
  const [flash, setFlash] = useState<string | null>(null);
  const [seenComments, setSeenComments] = useState<ReadonlySet<string>>(
    () => new Set(SAMPLE_SEEN_COMMENTS),
  );

  const markSeen = useCallback((ids: readonly string[]) => {
    setSeenComments((seen) =>
      ids.every((id) => seen.has(id)) ? seen : new Set([...seen, ...ids]),
    );
  }, []);

  const updateSubmission = useCallback(
    (id: string, changes: Omit<Submission, "id" | "createdAt" | "userId">) => {
      setSubmissions((list) => list.map((s) => (s.id === id ? { ...s, ...changes } : s)));
    },
    [],
  );

  const deleteSubmission = useCallback((id: string) => {
    setSubmissions((list) => list.filter((s) => s.id !== id));
    setComments((list) => list.filter((c) => c.submissionId !== id));
  }, []);

  const addComment = useCallback((submissionId: string, authorId: string, body: string) => {
    setComments((list) => [
      ...list,
      {
        id: crypto.randomUUID(),
        submissionId,
        authorId,
        body,
        createdAt: new Date().toISOString(),
      },
    ]);
  }, []);

  const deleteComment = useCallback((id: string) => {
    setComments((list) => list.filter((c) => c.id !== id));
  }, []);

  const saveSubmission = useCallback((input: Omit<Submission, "id" | "createdAt">) => {
    setSubmissions((list) => [
      ...list.filter(
        (s) =>
          !(input.homeworkId && s.userId === input.userId && s.homeworkId === input.homeworkId),
      ),
      { ...input, id: crypto.randomUUID(), createdAt: new Date().toISOString() },
    ]);
  }, []);

  const saveWeek = useCallback((nextHomework: readonly Homework[], nextWeeks: readonly Week[]) => {
    setHomework(nextHomework);
    setWeeks(nextWeeks);
  }, []);

  const store = useMemo<Store>(
    () => ({
      users: SAMPLE_USERS,
      weeks,
      homework,
      submissions,
      comments,
      saveSubmission,
      updateSubmission,
      deleteSubmission,
      addComment,
      deleteComment,
      saveWeek,
      seenComments,
      markSeen,
      flash,
      setFlash,
    }),
    [
      seenComments,
      markSeen,
      homework,
      weeks,
      saveWeek,
      submissions,
      comments,
      saveSubmission,
      updateSubmission,
      deleteSubmission,
      addComment,
      deleteComment,
      flash,
    ],
  );

  return <StoreContext value={store}>{children}</StoreContext>;
}

export function useSampleStore(): Store {
  const store = use(StoreContext);
  if (!store) throw new Error("SampleStoreProvider 안에서만 쓸 수 있어요");
  return store;
}
