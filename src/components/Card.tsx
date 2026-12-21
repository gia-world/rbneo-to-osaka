import type { ReactNode } from "react";
import { cx } from "@/lib/cx";
import { AppLink } from "./LeaveGuard";

type Tone = "plain" | "today" | "rest" | "soft";

const TONE: Record<Tone, string> = {
  plain: "border-[1.5px] border-hair",
  today: "border-2 border-accent",
  rest: "border-[1.5px] border-hair text-sub",
  soft: "border-[1.5px] border-soft bg-soft",
};

/** 배경은 늘 흰색이고 테두리로만 구분한다. soft는 참고 정보에만 쓴다. href가 있으면 누를 수 있다. */
export function Card({
  tone = "plain",
  href,
  className,
  children,
}: {
  tone?: Tone;
  href?: string;
  className?: string;
  children: ReactNode;
}) {
  const classes = cx("block rounded-card p-3", TONE[tone], className);
  if (href) {
    return (
      <AppLink href={href} className={classes}>
        {children}
      </AppLink>
    );
  }
  return <div className={classes}>{children}</div>;
}
