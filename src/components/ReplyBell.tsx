"use client";

import { useState } from "react";
import { cx } from "@/lib/cx";
import type { MemberColor } from "@/lib/types";
import { BottomSheet } from "./BottomSheet";
import { Icon } from "./Icon";
import { AppLink } from "./LeaveGuard";

export type ReplyRow = {
  id: string;
  color: MemberColor | null;
  /** "지혜 · 12/23 인터벌에 답글" */
  head: string;
  /** 코멘트 첫 줄 */
  text: string;
  unread: boolean;
  href: string;
};

/**
 * 코치 위클리 오른쪽 위 종. 코치 코멘트 뒤에 기록 주인이 단 답글을 모아 바텀시트로 보여준다.
 * 안 읽은 답글 수를 종에 붙이고, 목록에서는 안 읽은 것을 굵게 위로 둔다.
 */
export function ReplyBell({
  rows,
  unread,
  label,
}: {
  rows: readonly ReplyRow[];
  unread: number;
  /** "답글 알림, 새 답글 2개" */
  label: string;
}) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        aria-label={label}
        aria-haspopup="dialog"
        onClick={() => setIsOpen(true)}
        className="relative -mr-2.5 flex size-11 shrink-0 items-center justify-center rounded-inner text-ink"
      >
        <Icon name="bell" />
        {unread > 0 && (
          <span
            aria-hidden="true"
            className="absolute top-1 right-0.5 h-[18px] min-w-[18px] rounded-full bg-accent px-[5px] text-center text-[0.75rem] leading-[18px] font-bold text-white"
          >
            {unread}
          </span>
        )}
      </button>

      {isOpen && (
        <BottomSheet title="답글 알림" onClose={() => setIsOpen(false)}>
          {rows.length === 0 ? (
            <p className="mt-3 mb-4 text-sub">
              새 답글이 없어요. 코치님 코멘트에 멤버가 답글을 달면 여기에 모여요.
            </p>
          ) : (
            <ul className="flex flex-col">
              {rows.map((row) => (
                <li key={row.id} className="border-b border-hair last:border-b-0">
                  <AppLink
                    href={row.href}
                    aria-label={`${row.head}${row.unread ? ", 안 읽음" : ""}: ${row.text}`}
                    className="flex min-h-15 w-full items-center gap-2.5 py-2"
                  >
                    <span
                      aria-hidden="true"
                      className="size-3 shrink-0 rounded-full"
                      style={{ background: row.color ? `var(--color-m${row.color})` : undefined }}
                    />
                    <span className="min-w-0 flex-1">
                      <span className={cx("block", row.unread ? "font-bold" : "font-medium")}>
                        {row.head}
                      </span>
                      <span className="block truncate text-small text-sub">{row.text}</span>
                    </span>
                    {row.unread && (
                      <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-accent" />
                    )}
                  </AppLink>
                </li>
              ))}
            </ul>
          )}
        </BottomSheet>
      )}
    </>
  );
}
