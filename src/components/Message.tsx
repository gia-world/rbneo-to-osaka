import { cx } from "@/lib/cx";
import type { ReactNode } from "react";

/** 막지 않고 알려주는 안내. action에는 버튼을 넣을 수 있다. */
export function Notice({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div
      role="status"
      className="flex items-center gap-2.5 rounded-control bg-soft px-3 py-2.5 text-memo"
    >
      <span className="flex-1">{children}</span>
      {action}
    </div>
  );
}

export function ErrorText({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="text-memo font-semibold text-danger">
      {children}
    </p>
  );
}

/** 저장이나 등록을 마쳤을 때 잠깐 보인다. 바깥 영역이 늘 있어야 스크린리더가 읽는다. */
export function Toast({
  message,
  inverse = false,
}: {
  message: string | null;
  /** 어두운 화면(사진 크게 보기) 위에서는 흰 바탕 */
  inverse?: boolean;
}) {
  return (
    <div
      role="status"
      className="pointer-events-none fixed inset-x-0 bottom-22 z-40 mx-auto max-w-md px-4"
    >
      {message && (
        <p
          className={cx(
            "rounded-control px-4 py-3 text-center font-semibold",
            inverse ? "bg-white text-ink" : "bg-ink text-white",
          )}
        >
          {message}
        </p>
      )}
    </div>
  );
}
