import type { MemberColor } from "@/lib/types";
import { ProgressBar } from "./ProgressBar";

/**
 * 먼슬리 위쪽의 멤버별 달성률. 누르면 그 멤버를 달력에서 강조한다.
 * 고른 멤버는 멤버 색 테두리로 표시한다.
 */
export function MemberRate({
  name,
  color,
  percent,
  selected,
  onClick,
}: {
  name: string;
  color: MemberColor;
  /** 아직 셀 숙제가 없으면 null ("–") */
  percent: number | null;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className="min-h-11 rounded-inner border-2 px-2 py-1 text-left"
      style={{ borderColor: selected ? `var(--color-m${color})` : "transparent" }}
    >
      <span className="flex items-baseline justify-between gap-1">
        <span className="truncate text-small font-semibold">{name}</span>
        <span className="num text-title">{percent === null ? "–" : `${percent}%`}</span>
      </span>
      <span className="mt-0.5 block">
        <ProgressBar percent={percent ?? 0} color={color} label={`${name} 달성률`} />
      </span>
    </button>
  );
}
