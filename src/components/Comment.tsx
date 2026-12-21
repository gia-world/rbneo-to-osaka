import { cx } from "@/lib/cx";
import type { CommentAuthor } from "@/lib/types";

function authorName({ role, name }: CommentAuthor): string {
  if (role === "coach") return "코치님";
  return role === "staff" ? `스탭 ${name}` : name;
}

/** 배경색은 코치 코멘트에만 쓴다. 목록에서도 코치 코멘트를 맨 위에 둔다. */
export function Comment({ author, body }: { author: CommentAuthor; body: string }) {
  return (
    <p
      className={cx(
        "rounded-inner px-3 text-memo whitespace-pre-line",
        author.role === "coach" ? "bg-soft py-2.5" : "py-0.5",
      )}
    >
      <b className="font-bold">{authorName(author)}</b> {body}
    </p>
  );
}
