"use client";

import { BottomSheet } from "./BottomSheet";
import { Button } from "./Button";

/** 확인 창. 왼쪽 버튼은 늘 "닫기"이고 오른쪽 버튼이 실제 동작이다. */
export function ConfirmSheet({
  title,
  body,
  confirmLabel,
  danger = false,
  onConfirm,
  onClose,
}: {
  title: string;
  body: string;
  confirmLabel: string;
  danger?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <BottomSheet title={title} showClose={false} onClose={onClose}>
      <p className="mb-5 text-sub">{body}</p>
      <div className="grid grid-cols-2 gap-2">
        <Button variant="soft" onClick={onClose}>
          닫기
        </Button>
        <Button variant={danger ? "danger" : "primary"} onClick={onConfirm}>
          {confirmLabel}
        </Button>
      </div>
    </BottomSheet>
  );
}
