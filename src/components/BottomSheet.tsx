"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { LinkButton } from "./Button";

/**
 * 아래에서 올라오는 창. 브라우저 기본 <dialog>를 써서 Esc로 닫기와
 * 창 밖으로 초점이 나가지 않는 동작을 그대로 얻는다.
 */
export function BottomSheet({
  title,
  onClose,
  showClose = true,
  children,
}: {
  title: string;
  onClose: () => void;
  showClose?: boolean;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    dialog.showModal();
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
      dialog.close();
    };
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className="animate-sheet-up mx-auto mt-auto mb-0 max-h-[85dvh] w-full max-w-md overflow-y-auto rounded-t-sheet bg-white text-ink backdrop:bg-ink/45"
    >
      <div className="px-5 pt-6 pb-[max(24px,env(safe-area-inset-bottom))]">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-page font-bold">{title}</h2>
          {showClose && <LinkButton onClick={onClose}>닫기</LinkButton>}
        </div>
        {children}
      </div>
    </dialog>
  );
}
