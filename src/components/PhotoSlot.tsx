"use client";

import type { ChangeEvent, Ref } from "react";
import { cx } from "@/lib/cx";

/** 캡처 사진을 고르는 칸. 고른 뒤에는 미리보기가 보인다. */
export function PhotoSlot({
  title,
  hint,
  previewUrl,
  onSelect,
  inputRef,
}: {
  title: string;
  hint: string;
  previewUrl: string | null;
  onSelect: (file: File) => void;
  /** 다른 버튼에서 사진 고르기 창을 열 때 쓴다 (심박 추가). */
  inputRef?: Ref<HTMLInputElement>;
}) {
  function handleChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    // 같은 사진을 다시 골라도 change가 일어나게 비운다.
    e.target.value = "";
    if (file) onSelect(file);
  }

  return (
    <label
      className={cx(
        "relative flex min-h-24 cursor-pointer flex-col items-center justify-center overflow-hidden rounded-control border-[1.5px] p-2 text-center has-focus-visible:outline-3 has-focus-visible:outline-accent",
        previewUrl ? "border-accent bg-soft" : "border-dashed border-line",
      )}
    >
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        onChange={handleChange}
        className="sr-only"
      />
      {previewUrl ? (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element -- 올리기 전 미리보기(blob:)라 최적화 대상이 아니다 */}
          <img src={previewUrl} alt={`${title} 미리보기`} className="h-20 w-full object-contain" />
          <span className="mt-1 text-small font-semibold">{title} 바꾸기</span>
        </>
      ) : (
        <>
          <span className="font-semibold">+ {title}</span>
          <span className="text-small text-sub">{hint}</span>
        </>
      )}
    </label>
  );
}
