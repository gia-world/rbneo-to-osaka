"use client";

import { useEffect, useRef, useState } from "react";
import type { Photo, PhotoKind } from "@/lib/types";
import { LinkButton } from "./Button";

const LABEL: Record<PhotoKind, string> = {
  record: "기록 캡처",
  heart: "상세 심박",
  other: "사진",
};

/** 기록의 사진들. 누르면 전체 화면으로 크게 본다. url이 없는 사진은 넘기지 않는다. */
export function PhotoTiles({ photos, owner }: { photos: readonly Photo[]; owner: string }) {
  const [open, setOpen] = useState<Photo | null>(null);
  if (!photos.length) return null;

  return (
    <>
      <div className="grid grid-cols-2 gap-2">
        {photos.map((photo, i) => (
          <button
            key={`${photo.kind}-${i}`}
            type="button"
            onClick={() => setOpen(photo)}
            aria-label={`${owner} ${LABEL[photo.kind]} 크게 보기`}
            className="overflow-hidden rounded-inner border border-hair text-left"
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- 사용자가 올린 사진이라 크기를 미리 알 수 없다 */}
            <img src={photo.url!} alt="" className="h-28 w-full object-cover object-top" />
            <span className="block px-2.5 py-1.5 text-small text-sub">{LABEL[photo.kind]}</span>
          </button>
        ))}
      </div>
      {open && (
        <PhotoViewer
          photo={open}
          title={`${owner} ${LABEL[open.kind]}`}
          onClose={() => setOpen(null)}
        />
      )}
    </>
  );
}

function PhotoViewer({
  photo,
  title,
  onClose,
}: {
  photo: Photo;
  title: string;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      className="m-0 h-dvh max-h-none w-full max-w-none bg-white text-ink"
    >
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between px-4 pt-[env(safe-area-inset-top)]">
          <h2 className="font-bold">{title}</h2>
          <LinkButton onClick={onClose}>닫기</LinkButton>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element -- 사용자가 올린 사진이라 크기를 미리 알 수 없다 */}
        <img src={photo.url!} alt={title} className="min-h-0 flex-1 object-contain p-2" />
      </div>
    </dialog>
  );
}
