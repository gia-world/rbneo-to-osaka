import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cx } from "@/lib/cx";

/** 날짜, RPE, 주차처럼 여러 개를 늘어놓고 하나를 고르는 칸. */
export function Chip({
  selected,
  caption,
  note,
  className,
  children,
  ...props
}: {
  selected: boolean;
  /** 위에 붙는 작은 글자 (요일) */
  caption?: ReactNode;
  /** 아래에 붙는 작은 글자 (날짜, 등록 여부) */
  note?: ReactNode;
} & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      {...props}
      aria-pressed={selected}
      className={cx(
        "min-h-12 rounded-control border-[1.5px] text-center leading-tight font-semibold disabled:cursor-not-allowed disabled:text-line",
        selected ? "border-accent bg-accent text-white" : "border-hair bg-white text-ink",
        className,
      )}
    >
      {caption && <span className="block text-small font-medium">{caption}</span>}
      {children}
      {note && <span className="block text-small font-medium">{note}</span>}
    </button>
  );
}
