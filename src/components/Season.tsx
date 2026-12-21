"use client";

import { createContext, use, type ReactNode } from "react";
import type { SeasonMode } from "@/lib/season";

const SeasonContext = createContext<SeasonMode>("open");

/** PageShell이 화면마다 넣어 준다. 보기 전용이면 기록 올리기·수정 버튼을 숨긴다 (코멘트는 연다). */
export function SeasonProvider({ mode, children }: { mode: SeasonMode; children: ReactNode }) {
  return <SeasonContext value={mode}>{children}</SeasonContext>;
}

export function useIsReadOnly(): boolean {
  return use(SeasonContext) !== "open";
}
