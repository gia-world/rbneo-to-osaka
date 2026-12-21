"use client";

/** 여럿 중 하나를 고르는 전환 (전체/개인, 필수/선택/휴식). */
export function Segment<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="grid auto-cols-fr grid-flow-col rounded-control bg-hair p-[3px]"
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          className="min-h-11 rounded-inner px-2 text-center font-semibold aria-pressed:bg-white"
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
