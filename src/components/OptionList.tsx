"use client";

import { useId } from "react";

export type Option<T> = {
  value: T;
  label: string;
  /** 오른쪽 작은 글자 (선택 숙제, 토요 훈련) */
  note?: string;
  /** 골랐을 때 줄 안에 보여주는 안내 (대체 안내) */
  detail?: string | null;
};

/**
 * 하나를 고르는 세로 목록 (어떤 숙제인가요?).
 * 목록에 없는 것을 고르는 창은 화면에서 BottomSheet로 따로 연다.
 */
export function OptionList<T extends string>({
  label,
  options,
  value,
  onChange,
  hideLabel = false,
}: {
  label: string;
  options: readonly Option<T>[];
  value: T;
  onChange: (value: T) => void;
  /** 창 제목처럼 위에 이미 제목이 있으면 화면에서만 숨긴다. */
  hideLabel?: boolean;
}) {
  const name = useId();

  return (
    <fieldset>
      <legend className={hideLabel ? "sr-only" : "field-label"}>{label}</legend>
      <div className="divide-y divide-hair overflow-hidden rounded-control border-[1.5px] border-hair">
        {options.map((option) => {
          const checked = option.value === value;
          return (
            <label
              key={option.value}
              className="flex min-h-12 cursor-pointer items-center gap-2.5 px-3 py-1.5 font-medium has-checked:bg-soft has-checked:font-bold has-focus-visible:outline-3 has-focus-visible:-outline-offset-3 has-focus-visible:outline-accent"
            >
              <input
                type="radio"
                name={name}
                value={option.value}
                checked={checked}
                onChange={() => onChange(option.value)}
                className="size-5 shrink-0 appearance-none rounded-full border-2 border-sub bg-white checked:border-[6px] checked:border-accent focus-visible:outline-none"
              />
              <span className="min-w-0 flex-1">
                <span className="block">{option.label}</span>
                {checked && option.detail && (
                  <span className="block text-small font-medium text-accent">{option.detail}</span>
                )}
              </span>
              {option.note && (
                <span className="shrink-0 text-small font-normal text-sub">{option.note}</span>
              )}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
