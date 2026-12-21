"use client";

import { useId, useState } from "react";
import { LinkButton } from "./Button";

type Option<T> = { value: T; label: string; note?: string };

export type OptionSection<T> = {
  title: string;
  options: readonly Option<T>[];
  /** 고를 것이 없을 때 보여주는 글자 */
  emptyText: string;
};

function Options<T extends string>({
  name,
  options,
  value,
  onChange,
}: {
  name: string;
  options: readonly Option<T>[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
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
  );
}

/**
 * 하나를 고르는 세로 목록 (어떤 숙제인가요?).
 * more가 있으면 아래 버튼을 눌러 다른 묶음(지난주, 다음 주)을 펼친다.
 * 고른 값이 펼친 묶음에 있으면 처음부터 펼쳐 둔다.
 */
export function OptionList<T extends string>({
  label,
  options,
  value,
  onChange,
  more,
}: {
  label: string;
  options: readonly Option<T>[];
  value: T;
  onChange: (value: T) => void;
  more?: { label: string; sections: readonly OptionSection<T>[] };
}) {
  const name = useId();
  const [isOpen, setIsOpen] = useState(
    () => !!more?.sections.some((s) => s.options.some((o) => o.value === value)),
  );

  return (
    <fieldset>
      <legend className="field-label">{label}</legend>
      <Options name={name} options={options} value={value} onChange={onChange} />
      {more && !isOpen && (
        <LinkButton aria-expanded={false} onClick={() => setIsOpen(true)} className="mt-1">
          {more.label}
        </LinkButton>
      )}
      {more && isOpen && (
        <div className="mt-3 flex flex-col gap-3">
          {more.sections.map((section) => (
            <section key={section.title} aria-label={section.title}>
              <h3 className="mb-1.5 text-small font-semibold text-sub">{section.title}</h3>
              {section.options.length > 0 ? (
                <Options name={name} options={section.options} value={value} onChange={onChange} />
              ) : (
                <p className="text-memo text-sub">{section.emptyText}</p>
              )}
            </section>
          ))}
        </div>
      )}
    </fieldset>
  );
}
