import type { MemberColor } from "@/lib/types";
import { Chip } from "./Chip";

/**
 * 멤버 색 고르기. 다른 멤버가 가진 색은 누를 수 없고 "사용 중"으로 보인다.
 * 색은 달력, 현황표, 달성률 막대에서 그 멤버를 나타낸다.
 */
export function ColorPicker({
  choices,
  value,
  onChange,
}: {
  choices: readonly { color: MemberColor; taken: boolean }[];
  value: MemberColor | null;
  onChange: (color: MemberColor) => void;
}) {
  return (
    <div role="group" aria-label="멤버 색" className="grid grid-cols-3 gap-2">
      {choices.map(({ color, taken }) => (
        <Chip
          key={color}
          selected={value === color}
          disabled={taken}
          aria-label={`색 ${color}${taken ? ", 다른 멤버가 쓰는 중" : ""}`}
          onClick={() => onChange(color)}
          note={taken ? "사용 중" : undefined}
          className="flex min-h-20 flex-col items-center justify-center gap-1.5"
        >
          <span
            aria-hidden
            className="size-9 rounded-full border-2 border-white"
            style={{
              background: `var(--color-m${color})`,
              opacity: taken ? 0.35 : 1,
            }}
          />
        </Chip>
      ))}
    </div>
  );
}
