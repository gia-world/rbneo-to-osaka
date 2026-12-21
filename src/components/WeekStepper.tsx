"use client";

import type { ReactNode } from "react";
import { Icon } from "./Icon";

const ARROW =
  "flex h-11 w-10 shrink-0 items-center justify-center rounded-inner disabled:text-line";

/** 이전/다음 화살표만 있는 작은 이동 (달력 창의 달, 먼슬리의 달). 기본은 주 이동. */
export function WeekStepper({
  label,
  canPrev,
  canNext,
  onPrev,
  onNext,
  unit = "주",
}: {
  /** 가운데 글자. 먼슬리처럼 제목으로 쓸 때는 h1을 넘긴다. */
  label: ReactNode;
  /** 화살표를 읽어 줄 때 쓰는 단위: "이전 주", "이전 달" */
  unit?: "주" | "달";
  canPrev: boolean;
  canNext: boolean;
  onPrev: () => void;
  onNext: () => void;
}) {
  return (
    <div className="flex items-center">
      <button
        type="button"
        aria-label={`이전 ${unit}`}
        disabled={!canPrev}
        onClick={onPrev}
        className={ARROW}
      >
        <Icon name="left" size={20} />
      </button>
      <span aria-live="polite" className="text-small font-semibold">
        {label}
      </span>
      <button
        type="button"
        aria-label={`다음 ${unit}`}
        disabled={!canNext}
        onClick={onNext}
        className={ARROW}
      >
        <Icon name="right" size={20} />
      </button>
    </div>
  );
}
