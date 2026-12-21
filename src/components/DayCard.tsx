import type { ReactNode } from "react";
import { cx } from "@/lib/cx";
import { Card } from "./Card";
import { NewDot } from "./NewDot";

/**
 * 왼쪽에 요일과 날짜, 오른쪽에 제목과 내용을 두는 카드 (위클리, 내 기록).
 * aside는 제목 오른쪽 끝에 붙는 상태 글자나 RPE.
 */
export function DayCard({
  dayName,
  dayNumber,
  title,
  badge,
  aside,
  asideTone = "ink",
  sub,
  tone = "plain",
  isNew = false,
  href,
  children,
}: {
  dayName: string;
  dayNumber: number;
  title: string;
  /** 제목 옆 배지 (대회) */
  badge?: ReactNode;
  aside?: ReactNode;
  asideTone?: "accent" | "ink";
  sub?: string;
  tone?: "plain" | "today" | "rest";
  /** 새 코치 코멘트 점 */
  isNew?: boolean;
  href?: string;
  children?: ReactNode;
}) {
  return (
    <Card tone={tone} href={href} className="grid grid-cols-[38px_minmax(0,1fr)] gap-x-3">
      <span className="text-center">
        <span className="block text-small text-sub">{dayName}</span>
        <span className="num block text-[1.75rem] leading-none">{dayNumber}</span>
      </span>
      <span className="block min-w-0">
        <span className="flex items-start justify-between gap-2">
          <span className="flex min-w-0 items-center gap-1.5">
            <span className="text-title font-bold">{title}</span>
            {badge}
            {isNew && <NewDot />}
          </span>
          {aside && (
            <span
              className={cx(
                "shrink-0 text-small font-semibold",
                asideTone === "accent" ? "text-accent" : "text-ink",
              )}
            >
              {aside}
            </span>
          )}
        </span>
        {sub && <span className="block text-small text-sub">{sub}</span>}
        {children}
      </span>
    </Card>
  );
}
