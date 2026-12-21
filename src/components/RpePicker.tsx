"use client";

import { formatRpe, RPE_EMPTY_POSITION, RPE_MAX, RPE_MIN, RPE_STEP, rpeWord } from "@/lib/record";
import { cx } from "@/lib/cx";
import { LinkButton } from "./Button";

/**
 * RPE 1~10을 0.5 단위로 미는 슬라이더. 고른 값을 위에 크게 보여준다.
 * 처음엔 값이 없고("–"), 개인 러닝은 "선택 안 함"으로 남겨 둘 수 있다.
 */
export function RpePicker({
  value,
  onChange,
  optional = false,
}: {
  value: number | null;
  /** 개인 러닝은 RPE를 골라도 되고 안 골라도 된다. */
  optional?: boolean;
  onChange: (rpe: number | null) => void;
}) {
  const empty = value === null;
  const pick = (input: HTMLInputElement) => onChange(Number(input.value));

  return (
    <div>
      <label htmlFor="rpe" className="field-label">
        얼마나 힘들었나요? (RPE{optional ? ", 선택" : ""})
      </label>
      <div className="flex min-h-11 items-baseline justify-between gap-2">
        <span
          className={cx(
            "num leading-none",
            empty ? "text-sub" : "text-ink",
            empty && optional ? "text-title" : "text-[2.75rem]",
          )}
        >
          {empty ? (optional ? "선택 안 함" : "–") : formatRpe(value)}
        </span>
        <span className="text-small text-sub">{rpeWord(value, optional)}</span>
      </div>
      <input
        id="rpe"
        type="range"
        min={RPE_MIN}
        max={RPE_MAX}
        step={RPE_STEP}
        value={value ?? RPE_EMPTY_POSITION}
        aria-valuetext={empty ? "선택 안 함" : `RPE ${formatRpe(value)}`}
        onChange={(e) => pick(e.currentTarget)}
        // 가운데를 그대로 누르면 값이 바뀌지 않아 change가 오지 않는다. 그때도 고른 것으로 친다.
        onPointerUp={(e) => empty && pick(e.currentTarget)}
        className={cx("rpe-range", empty && "rpe-range-empty")}
      />
      <div className="flex justify-between text-small text-sub">
        <span>1 아주 쉬움</span>
        <span>10 최대</span>
      </div>
      {optional && !empty && (
        <LinkButton onClick={() => onChange(null)}>선택 안 함으로 되돌리기</LinkButton>
      )}
    </div>
  );
}
