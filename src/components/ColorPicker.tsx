import type { ColorChoice } from "@/lib/class-data";
import { cx } from "@/lib/cx";
import type { MemberColor } from "@/lib/types";

/**
 * 멤버 색 고르기. 6색을 3개씩 두 줄로 놓는다.
 * 빈 색은 "비어 있음", 고른 색은 "내 컬러", 다른 멤버가 고른 색은 흐리게 하고 그 이름을 적는다.
 * 색은 달력, 현황표, 달성률 막대에서 그 멤버를 나타낸다.
 */
export function ColorPicker({
  choices,
  value,
  onChange,
}: {
  choices: readonly ColorChoice[];
  value: MemberColor | null;
  onChange: (color: MemberColor) => void;
}) {
  return (
    <div role="radiogroup" aria-label="멤버 컬러" className="grid grid-cols-3 gap-2.5">
      {choices.map(({ color, takenBy }) => {
        const selected = value === color;
        return (
          <button
            key={color}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-disabled={takenBy !== null}
            aria-label={`컬러 ${color}${takenBy ? `, ${takenBy}님이 고름` : selected ? ", 선택됨" : ""}`}
            onClick={() => takenBy === null && onChange(color)}
            className={cx(
              "flex min-h-24 flex-col items-center justify-center gap-2 rounded-control bg-white",
              selected ? "border-2 border-accent bg-soft" : "border-[1.5px] border-hair",
              takenBy !== null && "cursor-not-allowed",
            )}
          >
            <span
              aria-hidden
              className={cx("size-10 rounded-full", takenBy !== null && "opacity-35")}
              style={{ background: `var(--color-m${color})` }}
            />
            <span
              className={cx(
                "text-small",
                selected ? "font-bold text-ink" : "font-medium",
                takenBy !== null ? "text-sub" : "text-ink",
              )}
            >
              {takenBy ?? (selected ? "내 컬러" : "비어 있음")}
            </span>
          </button>
        );
      })}
    </div>
  );
}
