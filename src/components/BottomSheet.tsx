"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { CloseButton } from "./Button";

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
    openWithoutFocusRing(dialog);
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
      tabIndex={-1}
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
          {showClose && <CloseButton onClick={onClose} />}
        </div>
        {children}
      </div>
    </dialog>
  );
}

/**
 * showModal()은 창 안의 첫 버튼에 초점을 보내서, 손가락으로 열어도 그 버튼에 파란 테두리가 생긴다.
 * 창 자체에 autofocus를 붙여 초점을 창에 두고, Tab을 누르면 그때부터 버튼에 테두리가 보이게 한다.
 */
export function openWithoutFocusRing(dialog: HTMLDialogElement) {
  dialog.setAttribute("autofocus", "");
  dialog.showModal();
  // autofocus를 창에 두는 것을 모르는 브라우저도 있어서 한 번 더 창으로 옮긴다.
  dialog.focus();
}
