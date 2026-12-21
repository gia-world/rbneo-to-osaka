"use client";

import { cx } from "@/lib/cx";
import type { CommentAuthor } from "@/lib/types";
import { Button, LinkButton } from "./Button";
import { useLayoutEffect, useRef } from "react";

/** 코치는 "코치님", 멤버와 스탭은 가입 때 확인한 이름 */
function authorName({ role, name }: CommentAuthor): string {
  return role === "coach" ? "코치님" : name;
}

/** 코멘트는 1000자까지 (DB comments.body 검사와 같다) */
export const COMMENT_MAX_LENGTH = 1000;
/** 입력칸은 쓰는 만큼 6줄까지 늘어나고, 그 뒤로는 칸 안에서 스크롤한다. */
const COMMENT_MAX_ROWS = 6;

function useAutoGrow(value: string) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const style = getComputedStyle(el);
    const line = parseFloat(style.lineHeight) || 24;
    const border = parseFloat(style.borderTopWidth) + parseFloat(style.borderBottomWidth);
    const padding = parseFloat(style.paddingTop) + parseFloat(style.paddingBottom);
    const max = line * COMMENT_MAX_ROWS + padding + border;
    el.style.height = "auto";
    // border-box라 scrollHeight(안쪽 여백 포함)에 테두리를 더한 높이가 글 전체가 보이는 높이
    const full = el.scrollHeight + border;
    el.style.height = `${Math.min(full, max)}px`;
    el.style.overflowY = full > max ? "auto" : "hidden";
  }, [value]);
  return ref;
}

/**
 * 배경색은 코치 코멘트에만 쓴다. 목록에서도 코치 코멘트를 맨 위에 둔다.
 * onDelete가 있으면 자기 코멘트라서 지울 수 있다.
 */
export function Comment({
  author,
  body,
  onDelete,
}: {
  author: CommentAuthor;
  body: string;
  onDelete?: () => void;
}) {
  return (
    <div
      className={cx(
        "flex items-start gap-2 rounded-inner px-3 text-memo",
        author.role === "coach" ? "bg-soft py-2.5" : "py-0.5",
      )}
    >
      <p className="min-w-0 flex-1 whitespace-pre-line [overflow-wrap:anywhere]">
        <b className="font-bold">{authorName(author)}</b> {body}
      </p>
      {onDelete && (
        <LinkButton onClick={onDelete} className="-my-2.5 shrink-0 text-sub">
          삭제
        </LinkButton>
      )}
    </div>
  );
}

/** 코멘트 입력. 내용이 없으면 "등록"을 누를 수 없다. */
export function CommentForm({
  label,
  value,
  onChange,
  onSubmit,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  onSubmit: (body: string) => void;
}) {
  const body = value.trim();
  const ref = useAutoGrow(value);

  return (
    <form
      className="flex items-end gap-1.5"
      onSubmit={(e) => {
        e.preventDefault();
        if (body) onSubmit(body);
      }}
    >
      <div className="min-w-0 flex-1">
        <textarea
          ref={ref}
          aria-label={label}
          placeholder="코멘트 남기기"
          rows={1}
          maxLength={COMMENT_MAX_LENGTH}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="field block resize-none"
        />
      </div>
      <Button type="submit" disabled={!body}>
        등록
      </Button>
    </form>
  );
}
