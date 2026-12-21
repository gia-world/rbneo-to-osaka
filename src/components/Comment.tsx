"use client";

import { cx } from "@/lib/cx";
import type { CommentAuthor } from "@/lib/types";
import { Button, LinkButton } from "./Button";
import { Input } from "./Field";

function authorName({ role, name }: CommentAuthor): string {
  if (role === "coach") return "코치님";
  return role === "staff" ? `스탭 ${name}` : name;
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

  return (
    <form
      className="flex gap-1.5"
      onSubmit={(e) => {
        e.preventDefault();
        if (body) onSubmit(body);
      }}
    >
      <div className="min-w-0 flex-1">
        <Input
          aria-label={label}
          placeholder="코멘트 남기기"
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      </div>
      <Button type="submit" disabled={!body}>
        등록
      </Button>
    </form>
  );
}
