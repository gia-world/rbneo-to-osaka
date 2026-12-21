"use client";

import { useId } from "react";

/** 하나를 고르는 세로 목록 (어떤 숙제인가요?). */
export function OptionList<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly { value: T; label: string; note?: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  const name = useId();

  return (
    <fieldset>
      <legend className="field-label">{label}</legend>
      <div className="divide-y divide-hair overflow-hidden rounded-control border-[1.5px] border-hair">
        {options.map((option) => (
          <label
            key={option.value}
            className="flex min-h-12 cursor-pointer items-center gap-2.5 px-3 font-medium has-checked:bg-soft has-checked:font-bold has-focus-visible:outline-3 has-focus-visible:-outline-offset-3 has-focus-visible:outline-accent"
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={option.value === value}
              onChange={() => onChange(option.value)}
              className="size-5 shrink-0 appearance-none rounded-full border-2 border-sub bg-white checked:border-[6px] checked:border-accent focus-visible:outline-none"
            />
            <span className="min-w-0 flex-1">{option.label}</span>
            {option.note && (
              <span className="shrink-0 text-small font-normal text-sub">{option.note}</span>
            )}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
