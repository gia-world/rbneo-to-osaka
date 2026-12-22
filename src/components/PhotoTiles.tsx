"use client";

import { useEffect, useRef, useState } from "react";
import type { Photo, PhotoKind } from "@/lib/types";
import { openWithoutFocusRing } from "./BottomSheet";
import { CloseButton } from "./Button";
import { photoFileName, photoViewerTitle, swipeStep } from "@/lib/detail";
import { Icon } from "./Icon";
import { Toast } from "./Message";

const LABEL: Record<PhotoKind, string> = {
  record: "기록 캡처",
  heart: "상세 심박",
};

const ORDER: readonly PhotoKind[] = ["record", "heart"];

type ViewerPhoto = { url: string; kind: PhotoKind; n: number };

/**
 * 기록의 사진. 칸마다 첫 장과 남은 장수("+2")를 보여주고,
 * 누르면 전체 화면으로 크게 본다. 한 기록의 기록 캡처와 상세 심박을 이어서 넘겨본다.
 * 올리지 않은 칸은 보여주지 않는다.
 */
export function PhotoTiles({
  photos,
  owner,
  runDate,
  canDownload = false,
}: {
  photos: readonly Photo[];
  owner: string;
  /** 뛴 날짜. 크게 보기 위쪽과 저장 파일 이름에 쓴다. */
  runDate: string;
  /** 코치만: 크게 볼 때 지금 보는 사진을 폰에 저장하는 버튼 */
  canDownload?: boolean;
}) {
  const [start, setStart] = useState<number | null>(null);
  const list: ViewerPhoto[] = ORDER.flatMap((kind) =>
    photos.filter((p) => p.kind === kind && p.url).map((p, i) => ({ url: p.url!, kind, n: i + 1 })),
  );
  const groups = ORDER.map((kind) => ({
    kind,
    count: list.filter((p) => p.kind === kind).length,
    first: list.findIndex((p) => p.kind === kind),
    thumb: photos.find((p) => p.kind === kind && p.url)?.thumbUrl,
  })).filter((g) => g.count);
  if (!groups.length) return null;

  return (
    <>
      <div className="grid grid-cols-2 gap-2">
        {groups.map(({ kind, count, first, thumb }) => (
          <button
            key={kind}
            type="button"
            onClick={() => setStart(first)}
            aria-label={`${owner} ${LABEL[kind]} ${count}장 크게 보기`}
            className="relative overflow-hidden rounded-inner border border-hair text-left"
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- 사용자가 올린 사진이라 크기를 미리 알 수 없다 */}
            <img
              src={thumb ?? list[first].url}
              alt=""
              loading="lazy"
              className="h-28 w-full object-cover object-top"
            />
            <span className="block px-2.5 py-1.5 text-small text-sub">{LABEL[kind]}</span>
            {count > 1 && (
              <span className="absolute right-2 bottom-2 rounded-full bg-ink px-2 text-small font-semibold text-white">
                +{count - 1}
              </span>
            )}
          </button>
        ))}
      </div>
      {start !== null && (
        <PhotoViewer
          photos={list}
          start={start}
          owner={owner}
          runDate={runDate}
          canDownload={canDownload}
          onClose={() => setStart(null)}
        />
      )}
    </>
  );
}

function PhotoViewer({
  photos,
  start,
  owner,
  runDate,
  canDownload,
  onClose,
}: {
  photos: readonly ViewerPhoto[];
  start: number;
  owner: string;
  runDate: string;
  canDownload: boolean;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState(start);
  const [toast, setToast] = useState<string | null>(null);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const go = (delta: number) =>
    setIndex((i) => Math.min(photos.length - 1, Math.max(0, i + delta)));
  const photo = photos[index];
  const title = photoViewerTitle(owner, runDate);

  useEffect(() => {
    const dialog = ref.current;
    if (dialog) openWithoutFocusRing(dialog);
    // 열려 있는 동안 뒤 화면이 스크롤되지 않게 막는다 (아이폰에서 대각선으로 밀면 화면이 흔들렸다).
    const root = document.documentElement;
    const before = root.style.overflow;
    root.style.overflow = "hidden";
    return () => {
      root.style.overflow = before;
      dialog?.close();
    };
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(timer);
  }, [toast]);

  return (
    <dialog
      ref={ref}
      tabIndex={-1}
      aria-label={`${title} 사진`}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") go(-1);
        if (e.key === "ArrowRight") go(1);
      }}
      // 창 안에서는 세로로 끌리지 않고(touch-action: pan-x) 고무줄처럼 튕기지도 않는다. 두 손가락 확대는 된다.
      className="mx-auto my-0 h-dvh max-h-none w-full max-w-md touch-pan-x touch-pinch-zoom overflow-hidden overscroll-none bg-ink text-white backdrop:bg-ink"
    >
      <div className="flex h-full flex-col px-4 pt-[env(safe-area-inset-top)] pb-[max(16px,env(safe-area-inset-bottom))]">
        <div className="flex items-center justify-between gap-2">
          <h2 className="min-w-0">
            <span className="block font-semibold">{title}</span>
            <span className="block text-small text-white/80">{LABEL[photo.kind]}</span>
          </h2>
          <div className="flex shrink-0 items-center gap-1">
            {canDownload && (
              <DownloadButton
                url={photo.url}
                fileName={photoFileName(owner, runDate, photo.kind, photo.n)}
                onDownloaded={() => setToast("사진을 내려받았어요")}
              />
            )}
            <CloseButton onClick={onClose} />
          </div>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element -- 사용자가 올린 사진이라 크기를 미리 알 수 없다 */}
        <img
          src={photo.url}
          alt={`${owner} ${LABEL[photo.kind]} ${photo.n}`}
          onTouchStart={(e) =>
            (touchStart.current =
              e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null)
          }
          onTouchEnd={(e) => {
            const from = touchStart.current;
            touchStart.current = null;
            if (!from) return;
            const { clientX, clientY } = e.changedTouches[0];
            const step = swipeStep(clientX - from.x, clientY - from.y);
            if (step) go(step);
          }}
          className="mt-2 min-h-0 flex-1 rounded-inner bg-white object-contain"
        />
        {photos.length > 1 && (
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
              {index + 1} / {photos.length}
            </span>
            <button
              type="button"
              aria-label="다음 사진"
              disabled={index === photos.length - 1}
              onClick={() => go(1)}
              className="flex h-11 w-10 items-center justify-center disabled:opacity-35"
            >
              <Icon name="right" size={22} />
            </button>
          </div>
        )}
      </div>
      <Toast message={toast} inverse />
    </dialog>
  );
}

/**
 * 지금 보는 사진 한 장을 폰에 저장한다. 아이폰 사파리는 링크 다운로드로 사진 앱에 넣을 수 없어서
 * 공유 시트(이미지 저장)를 먼저 쓰고, 공유를 못 하는 브라우저는 파일로 내려받는다.
 */
function DownloadButton({
  url,
  fileName,
  onDownloaded,
}: {
  url: string;
  fileName: string;
  /** 공유 시트 대신 파일로 내려받았을 때만 안내한다. */
  onDownloaded: () => void;
}) {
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
      onDownloaded();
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
