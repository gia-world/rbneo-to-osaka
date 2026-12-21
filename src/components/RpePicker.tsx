"use client";

import { rpeWord } from "@/lib/record";
import { Chip } from "./Chip";

/** RPE 1~10 고르기. 오른쪽 위에 고른 값의 뜻을 보여준다. */
export function RpePicker({
  value,
  onChange,
}: {
  value: number | null;
  onChange: (rpe: number) => void;
}) {
  return (
    <fieldset>
      <legend className="flex w-full items-center justify-between gap-2">
        <span className="field-label">얼마나 힘들었나요? (RPE)</span>
        <span className="mb-1.5 text-small text-sub">{rpeWord(value)}</span>
      </legend>
      <div className="grid grid-cols-5 gap-1.5">
        {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
          <Chip
            key={n}
            selected={value === n}
            aria-label={`RPE ${n}`}
            onClick={() => onChange(n)}
            className="num text-[1.3125rem]"
          >
            {n}
          </Chip>
        ))}
      </div>
    </fieldset>
  );
}
