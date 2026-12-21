import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cx } from "@/lib/cx";

/** 날짜, RPE, 주차처럼 여러 개를 늘어놓고 하나를 고르는 칸. */
export function Chip({
  selected,
  caption,
  note,
  marked = false,
  className,
  children,
  ...props
}: {
  selected: boolean;
  /** 위에 붙는 작은 글자 (요일) */
  caption?: ReactNode;
  /** 아래에 붙는 작은 글자 (날짜, 등록 여부) */
  note?: ReactNode;
  /** 오른쪽 위 작은 점 (기록 올리기: 이미 기록을 올린 날). 스크린리더에는 "기록 있음"으로 읽힌다. */
  marked?: boolean;
} & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      {...props}
      aria-pressed={selected}
      className={cx(
        "relative min-h-12 rounded-control border-[1.5px] text-center leading-tight font-semibold disabled:cursor-not-allowed disabled:text-line",
        selected ? "border-accent bg-accent text-white" : "border-hair bg-white text-ink",
        className,
      )}
    >
      {caption && <span className="block text-small font-medium">{caption}</span>}
      {children}
      {marked && (
        <>
          <span
            aria-hidden="true"
            className={cx(
              "absolute top-1 right-1 size-1.5 rounded-full",
              selected ? "bg-white" : "bg-accent",
            )}
          />
          <span className="sr-only">, 기록 있음</span>
        </>
      )}
      {note && <span className="block text-small font-medium">{note}</span>}
    </button>
  );
}

/** 날짜 칩 아래 범례: 파란 점 = 이미 기록을 올린 날. 칩의 marked 점과 같은 모양. */
export function MarkedLegend({ className }: { className?: string }) {
  return (
    <p className={cx("flex items-center gap-1.5 text-small text-sub", className)}>
      <span aria-hidden="true" className="size-1.5 rounded-full bg-accent" />
      이미 기록을 올린 날
    </p>
  );
}
