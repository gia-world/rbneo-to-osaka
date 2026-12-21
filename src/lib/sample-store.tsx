"use client";

import { createContext, use, useCallback, useMemo, useState, type ReactNode } from "react";
import {
  SAMPLE_COMMENTS,
  SAMPLE_HOMEWORK,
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
  /** 다른 화면으로 넘어간 뒤 보여줄 안내 */
  flash: string | null;
  setFlash: (message: string | null) => void;
};

const StoreContext = createContext<Store | null>(null);

export function SampleStoreProvider({ children }: { children: ReactNode }) {
  const [submissions, setSubmissions] = useState<readonly Submission[]>(SAMPLE_SUBMISSIONS);
  const [flash, setFlash] = useState<string | null>(null);

  const saveSubmission = useCallback((input: Omit<Submission, "id" | "createdAt">) => {
    setSubmissions((list) => [
      ...list.filter(
        (s) =>
          !(input.homeworkId && s.userId === input.userId && s.homeworkId === input.homeworkId),
      ),
      { ...input, id: crypto.randomUUID(), createdAt: new Date().toISOString() },
    ]);
  }, []);

  const store = useMemo<Store>(
    () => ({
      users: SAMPLE_USERS,
      weeks: SAMPLE_WEEKS,
      homework: SAMPLE_HOMEWORK,
      submissions,
      comments: SAMPLE_COMMENTS,
      saveSubmission,
      flash,
      setFlash,
    }),
    [submissions, saveSubmission, flash],
  );

  return <StoreContext value={store}>{children}</StoreContext>;
}

export function useSampleStore(): Store {
  const store = use(StoreContext);
  if (!store) throw new Error("SampleStoreProvider 안에서만 쓸 수 있어요");
  return store;
}
