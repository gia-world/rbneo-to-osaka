"use client";

import type { ChangeEvent, Ref } from "react";
import { Icon } from "./Icon";

/**
 * 사진 칸 하나 (기록 캡처, 상세 심박). 칸마다 limit장까지 올린다.
 * 비어 있으면 한 줄 전체 너비의 점선 버튼, 고르면 이름과 장수 아래에 썸네일과 "+ 추가"를 둔다.
 */
export function PhotoGroup({
  title,
  hint,
  photos,
  limit,
  onAdd,
  onRemove,
  inputRef,
}: {
  title: string;
  /** "(필수)", "(선택)" */
  hint: string;
  photos: readonly string[];
  limit: number;
  onAdd: (files: File[]) => void;
  onRemove: (index: number) => void;
  /** 다른 버튼에서 사진 고르기 창을 열 때 쓴다 (심박 추가). */
  inputRef?: Ref<HTMLInputElement>;
}) {
  function handleChange(e: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []).slice(0, limit - photos.length);
    // 같은 사진을 다시 골라도 change가 일어나게 비운다.
    e.target.value = "";
    if (files.length) onAdd(files);
  }

  const input = (label: string) => (
    <input
      ref={inputRef}
      aria-label={label}
      type="file"
      accept="image/*"
      multiple
      onChange={handleChange}
      className="sr-only"
    />
  );

  if (!photos.length) {
    return (
      <label className="flex min-h-19 cursor-pointer flex-col items-center justify-center rounded-control border-[1.5px] border-dashed border-line text-center font-semibold has-focus-visible:outline-3 has-focus-visible:outline-accent">
        {input(`${title} 추가`)}+ {title}
        <span className="text-small font-normal text-sub">{hint}</span>
      </label>
    );
  }

  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between">
        <span className="font-semibold">{title}</span>
        <span className="num text-small text-sub">
          {photos.length}/{limit}
        </span>
      </div>
      <div className="grid grid-cols-5 gap-1.5">
        {photos.map((url, i) => (
          <span
            key={url}
            className="relative aspect-square overflow-hidden rounded-inner border border-hair"
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- 올리기 전 미리보기(blob:)라 최적화 대상이 아니다 */}
            <img
              src={url}
              alt={`${title} ${i + 1}`}
              loading="lazy"
              className="size-full object-cover"
            />
            <button
              type="button"
              aria-label={`${title} ${i + 1} 빼기`}
              onClick={() => onRemove(i)}
              className="absolute top-0 right-0 flex size-11 items-start justify-end p-1"
            >
              <span className="flex size-5.5 items-center justify-center rounded-full bg-ink text-white">
                <Icon name="close" size={14} weight={2.5} />
              </span>
            </button>
          </span>
        ))}
        {photos.length < limit && (
          <label className="flex aspect-square cursor-pointer items-center justify-center rounded-inner border-[1.5px] border-dashed border-line text-small font-semibold has-focus-visible:outline-3 has-focus-visible:outline-accent">
            {input(`${title} 추가`)}
            <span aria-hidden="true">+ 추가</span>
          </label>
        )}
      </div>
    </div>
  );
}
