import type { ReactNode } from "react";
import type { MemberColor } from "@/lib/types";
import { TextLink } from "./Button";
import { Card } from "./Card";
import { formatRpe } from "@/lib/record";

/**
 * 멤버 한 명의 기록 (숙제 상세, 먼슬리 날짜).
 * 이름 앞의 점은 멤버 색이고, 오른쪽에 RPE와 내 기록이면 "수정"을 둔다.
 */
export function RecordCard({
  name,
  color,
  note,
  rpe,
  badge,
  editHref,
  children,
}: {
  name: string;
  color: MemberColor;
  note?: string;
  rpe: number | null;
  badge?: ReactNode;
  editHref?: string;
  /** 사진, 코멘트 */
  children?: ReactNode;
}) {
  return (
    <Card className="flex flex-col gap-2.5">
      <div className="flex min-h-11 flex-wrap items-center gap-x-2">
        <span
          aria-hidden="true"
          className="size-3.5 shrink-0 rounded-full"
          style={{ background: `var(--color-m${color})` }}
        />
        <b>{name}</b>
        {note && <span className="text-small text-sub">{note}</span>}
        {badge}
        <span className="ml-auto flex items-center gap-1">
          {rpe !== null && <span className="num text-[1.25rem]">RPE {formatRpe(rpe)}</span>}
          {editHref && <TextLink href={editHref}>수정</TextLink>}
        </span>
      </div>
      {children}
    </Card>
  );
}

/** 기록의 메모. 긴 링크도 줄을 바꾼다. */
export function RecordMemo({ children }: { children: string }) {
  return <p className="text-memo whitespace-pre-line [overflow-wrap:anywhere]">{children}</p>;
}
