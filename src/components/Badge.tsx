import type { ReactNode } from "react";
import { cx } from "@/lib/cx";

/** 누를 수 없는 작은 표시 (코멘트 대기). 숙제 종류는 KindBadge를 쓴다. */
export function Badge({ tone = "accent", children }: { tone?: "accent"; children: ReactNode }) {
  return (
    <span
      className={cx(
        "shrink-0 rounded-full border px-2.5 text-badge font-semibold",
        tone === "accent" && "border-accent text-accent",
      )}
    >
      {children}
    </span>
  );
}
