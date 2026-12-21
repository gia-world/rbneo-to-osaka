"use client";

import { Icon } from "./Icon";

const ARROW =
  "flex h-11 w-10 shrink-0 items-center justify-center rounded-inner disabled:text-line";

/** 이전 주/다음 주 화살표만 있는 작은 주 이동 (기록 올리기의 날짜 칸). */
export function WeekStepper({
  label,
  canPrev,
  canNext,
  onPrev,
  onNext,
}: {
  label: string;
  canPrev: boolean;
  canNext: boolean;
  onPrev: () => void;
  onNext: () => void;
}) {
  return (
    <div className="flex items-center">
      <button
        type="button"
        aria-label="이전 주"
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
        aria-label="다음 주"
        disabled={!canNext}
        onClick={onNext}
        className={ARROW}
      >
        <Icon name="right" size={20} />
      </button>
    </div>
  );
}
