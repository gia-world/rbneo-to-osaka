"use client";

import { useEffect, useRef, useState } from "react";
import type { Photo, PhotoKind } from "@/lib/types";
import { openWithoutFocusRing } from "./BottomSheet";
import { CloseButton } from "./Button";
import { Icon } from "./Icon";

const LABEL: Record<PhotoKind, string> = {
  record: "기록 캡처",
  heart: "상세 심박",
};

const ORDER: readonly PhotoKind[] = ["record", "heart"];

/**
 * 기록의 사진. 칸마다 첫 장과 남은 장수("+2")를 보여주고,
 * 누르면 전체 화면으로 크게 보며 옆으로 넘긴다. 올리지 않은 칸은 보여주지 않는다.
 */
export function PhotoTiles({
  photos,
  owner,
  canDownload = false,
}: {
  photos: readonly Photo[];
  owner: string;
  /** 코치만: 크게 볼 때 지금 보는 사진을 폰에 저장하는 버튼 */
  canDownload?: boolean;
}) {
  const [open, setOpen] = useState<PhotoKind | null>(null);
  const groups = ORDER.map((kind) => ({
    kind,
    urls: photos.filter((p) => p.kind === kind && p.url).map((p) => p.url!),
    thumb: photos.find((p) => p.kind === kind && p.url)?.thumbUrl,
  })).filter((g) => g.urls.length);
  if (!groups.length) return null;
  const openGroup = groups.find((g) => g.kind === open);

  return (
    <>
      <div className="grid grid-cols-2 gap-2">
        {groups.map(({ kind, urls, thumb }) => (
          <button
            key={kind}
            type="button"
            onClick={() => setOpen(kind)}
            aria-label={`${owner} ${LABEL[kind]} ${urls.length}장 크게 보기`}
            className="relative overflow-hidden rounded-inner border border-hair text-left"
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- 사용자가 올린 사진이라 크기를 미리 알 수 없다 */}
            <img
              src={thumb ?? urls[0]}
              alt=""
              loading="lazy"
              className="h-28 w-full object-cover object-top"
            />
            <span className="block px-2.5 py-1.5 text-small text-sub">{LABEL[kind]}</span>
            {urls.length > 1 && (
              <span className="absolute right-2 bottom-2 rounded-full bg-ink px-2 text-small font-semibold text-white">
                +{urls.length - 1}
              </span>
            )}
          </button>
        ))}
      </div>
      {openGroup && (
        <PhotoViewer
          urls={openGroup.urls}
          title={`${owner} ${LABEL[openGroup.kind]}`}
          canDownload={canDownload}
          onClose={() => setOpen(null)}
        />
      )}
    </>
  );
}

function PhotoViewer({
  urls,
  title,
  canDownload,
  onClose,
}: {
  urls: readonly string[];
  title: string;
  canDownload: boolean;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState(0);
  const touchX = useRef<number | null>(null);
  const go = (delta: number) => setIndex((i) => Math.min(urls.length - 1, Math.max(0, i + delta)));

  useEffect(() => {
    const dialog = ref.current;
    if (dialog) openWithoutFocusRing(dialog);
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      tabIndex={-1}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") go(-1);
        if (e.key === "ArrowRight") go(1);
      }}
      className="m-0 h-dvh max-h-none w-full max-w-none bg-ink text-white"
    >
      <div className="flex h-full flex-col px-4 pt-[env(safe-area-inset-top)] pb-[max(16px,env(safe-area-inset-bottom))]">
        <div className="flex items-center justify-between">
          <h2 className="font-bold">{title}</h2>
          <div className="flex items-center gap-1">
            {canDownload && (
              <DownloadButton url={urls[index]} fileName={`${title} ${index + 1}.jpg`} />
            )}
            <CloseButton onClick={onClose} />
          </div>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element -- 사용자가 올린 사진이라 크기를 미리 알 수 없다 */}
        <img
          src={urls[index]}
          alt={`${title} ${index + 1}/${urls.length}`}
          onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
          onTouchEnd={(e) => {
            if (touchX.current === null) return;
            const dx = e.changedTouches[0].clientX - touchX.current;
            if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
            touchX.current = null;
          }}
          className="min-h-0 flex-1 rounded-inner bg-white object-contain"
        />
        {urls.length > 1 && (
          <div className="mt-2 flex items-center justify-between">
            <button
              type="button"
              aria-label="이전 사진"
              disabled={index === 0}
              onClick={() => go(-1)}
              className="flex h-11 w-10 items-center justify-center disabled:opacity-35"
            >
              <Icon name="left" size={22} />
            </button>
            <span className="num text-[1.25rem]">
              {index + 1} / {urls.length}
            </span>
            <button
              type="button"
              aria-label="다음 사진"
              disabled={index === urls.length - 1}
              onClick={() => go(1)}
              className="flex h-11 w-10 items-center justify-center disabled:opacity-35"
            >
              <Icon name="right" size={22} />
            </button>
          </div>
        )}
      </div>
    </dialog>
  );
}

/**
 * 지금 보는 사진 한 장을 폰에 저장한다. 아이폰 사파리는 링크 다운로드로 사진 앱에 넣을 수 없어서
 * 공유 시트(이미지 저장)를 먼저 쓰고, 공유를 못 하는 브라우저는 파일로 내려받는다.
 */
function DownloadButton({ url, fileName }: { url: string; fileName: string }) {
  const [isSaving, setIsSaving] = useState(false);

  async function save() {
    setIsSaving(true);
    try {
      const blob = await fetch(url).then((r) => {
        if (!r.ok) throw new Error(String(r.status));
        return r.blob();
      });
      const file = new File([blob], fileName, { type: blob.type || "image/jpeg" });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file] }).catch(() => {});
        return;
      }
      const link = document.createElement("a");
      link.href = URL.createObjectURL(file);
      link.download = fileName;
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    } catch {
      // 받아 오지 못하면 새 탭에서 열어 길게 눌러 저장하게 한다.
      window.open(url, "_blank", "noopener");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <button
      type="button"
      aria-label="사진 저장"
      onClick={save}
      disabled={isSaving}
      className="flex size-11 items-center justify-center rounded-inner disabled:opacity-60"
    >
      <Icon name="download" weight={2.2} />
    </button>
  );
}
